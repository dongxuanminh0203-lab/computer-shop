const crypto = require("crypto");

const db = require("../config/database");
const { hashPassword } = require("../utils/auth");

const getSuppliers = async () => {
    const [rows] = await db.query(`
        SELECT MaNCC, TenNCC, SDT, DiaChi
        FROM nhacungcap
        ORDER BY TenNCC
    `);
    return rows;
};

const createSupplier = async ({ name, phone, address }) => {
    const [result] = await db.query(`
        INSERT INTO nhacungcap (TenNCC, SDT, DiaChi)
        VALUES (?, ?, ?)
    `, [name, phone || null, address || null]);

    return {
        MaNCC: Number(result.insertId),
        TenNCC: name,
        SDT: phone || null,
        DiaChi: address || null
    };
};

const updateSupplier = async (id, { name, phone, address }) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [suppliers] = await connection.query(
            "SELECT MaNCC FROM nhacungcap WHERE MaNCC = ? FOR UPDATE",
            [id]
        );
        if (!suppliers[0]) {
            await connection.rollback();
            return null;
        }

        await connection.query(`
            UPDATE nhacungcap
            SET TenNCC = ?, SDT = ?, DiaChi = ?
            WHERE MaNCC = ?
        `, [name, phone || null, address || null, id]);
        await connection.commit();
        return {
            MaNCC: id,
            TenNCC: name,
            SDT: phone || null,
            DiaChi: address || null
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const deleteSupplier = async (id) => {
    const [result] = await db.query(
        "DELETE FROM nhacungcap WHERE MaNCC = ?",
        [id]
    );
    return result.affectedRows > 0;
};

const getReceipts = async () => {
    const [rows] = await db.query(`
        SELECT pn.MaPN, pn.MaNCC, pn.MaNV, pn.NgayNhap, pn.TongTien, pn.GhiChu,
            ncc.TenNCC, nv.HoTen AS TenNhanVien,
            COUNT(ct.MaSP) AS SoMatHang,
            COALESCE(SUM(ct.SoLuong), 0) AS TongSoLuong
        FROM phieunhapkho pn
        INNER JOIN nhacungcap ncc ON ncc.MaNCC = pn.MaNCC
        INNER JOIN nhanvien nv ON nv.MaNV = pn.MaNV
        LEFT JOIN chitietphieunhap ct ON ct.MaPN = pn.MaPN
        GROUP BY pn.MaPN, pn.MaNCC, pn.MaNV, pn.NgayNhap, pn.TongTien, pn.GhiChu,
            ncc.TenNCC, nv.HoTen
        ORDER BY pn.NgayNhap DESC, pn.MaPN DESC
        LIMIT 100
    `);

    return rows.map((row) => ({
        ...row,
        MaPN: Number(row.MaPN),
        MaNCC: Number(row.MaNCC),
        MaNV: Number(row.MaNV),
        TongTien: Number(row.TongTien),
        SoMatHang: Number(row.SoMatHang),
        TongSoLuong: Number(row.TongSoLuong)
    }));
};

const getReceiptById = async (id) => {
    const [receipts] = await db.query(`
        SELECT pn.MaPN, pn.MaNCC, pn.MaNV, pn.NgayNhap, pn.TongTien,
            pn.GhiChu, ncc.TenNCC, nv.HoTen AS TenNhanVien
        FROM phieunhapkho pn
        INNER JOIN nhacungcap ncc ON ncc.MaNCC = pn.MaNCC
        INNER JOIN nhanvien nv ON nv.MaNV = pn.MaNV
        WHERE pn.MaPN = ?
    `, [id]);

    if (!receipts[0]) return null;

    const [items] = await db.query(`
        SELECT ct.MaSP, sp.MaSKU, sp.TenSP, ct.SoLuong, ct.GiaNhap
        FROM chitietphieunhap ct
        INNER JOIN sanpham sp ON sp.MaSP = ct.MaSP
        WHERE ct.MaPN = ?
        ORDER BY sp.TenSP
    `, [id]);

    return {
        ...receipts[0],
        MaPN: Number(receipts[0].MaPN),
        MaNCC: Number(receipts[0].MaNCC),
        MaNV: Number(receipts[0].MaNV),
        TongTien: Number(receipts[0].TongTien),
        Items: items.map((item) => ({
            ...item,
            MaSP: Number(item.MaSP),
            SoLuong: Number(item.SoLuong),
            GiaNhap: Number(item.GiaNhap)
        }))
    };
};

const getOrCreateEmployeeId = async (connection, account) => {
    const [employees] = await connection.query(`
        SELECT MaNV, TrangThai
        FROM nhanvien
        WHERE LOWER(Email) = LOWER(?)
        LIMIT 1
        FOR UPDATE
    `, [account.Email]);

    if (employees[0]) {
        if (employees[0].TrangThai !== "DangLam") {
            const error = new Error("Hồ sơ nhân viên của tài khoản này không ở trạng thái đang làm.");
            error.code = "PURCHASE_EMPLOYEE_INACTIVE";
            throw error;
        }
        return Number(employees[0].MaNV);
    }

    let [roles] = await connection.query(`
        SELECT MaCV
        FROM chucvu
        WHERE TenCV = 'Nhân viên kho'
        LIMIT 1
    `);
    if (!roles[0]) {
        const [roleResult] = await connection.query(`
            INSERT INTO chucvu (TenCV, MoTa)
            VALUES ('Nhân viên kho', 'Hồ sơ kho hàng được tạo từ tài khoản nhân viên.')
        `);
        roles = [{ MaCV: roleResult.insertId }];
    }

    const unusablePasswordHash = await hashPassword(crypto.randomBytes(32).toString("hex"));
    const [employeeResult] = await connection.query(`
        INSERT INTO nhanvien (MaCV, HoTen, Email, SDT, MatKhau)
        VALUES (?, ?, ?, ?, ?)
    `, [
        roles[0].MaCV,
        account.HoTen,
        account.Email,
        account.SoDienThoai || null,
        unusablePasswordHash
    ]);

    return Number(employeeResult.insertId);
};

const createReceipt = async ({ account, supplierId, note, items, total }) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [suppliers] = await connection.query(
            "SELECT MaNCC FROM nhacungcap WHERE MaNCC = ? FOR UPDATE",
            [supplierId]
        );
        if (!suppliers[0]) {
            const error = new Error("Không tìm thấy nhà cung cấp.");
            error.code = "PURCHASE_SUPPLIER_NOT_FOUND";
            throw error;
        }

        const productIds = items.map((item) => item.MaSP);
        const [products] = await connection.query(`
            SELECT MaSP, GiaNhap, SoLuongTon
            FROM sanpham
            WHERE MaSP IN (${productIds.map(() => "?").join(",")})
            FOR UPDATE
        `, productIds);
        if (products.length !== productIds.length) {
            const error = new Error("Một hoặc nhiều sản phẩm không còn tồn tại.");
            error.code = "PURCHASE_PRODUCT_NOT_FOUND";
            throw error;
        }

        const productsById = new Map(
            products.map((product) => [Number(product.MaSP), product])
        );
        if (items.some((item) =>
            Number(productsById.get(item.MaSP).SoLuongTon) + item.SoLuong > 2147483647
        )) {
            const error = new Error("Số lượng nhập vượt quá giới hạn tồn kho.");
            error.code = "PURCHASE_STOCK_LIMIT";
            throw error;
        }

        const employeeId = await getOrCreateEmployeeId(connection, account);
        const [receiptResult] = await connection.query(`
            INSERT INTO phieunhapkho (MaNCC, MaNV, TongTien, GhiChu)
            VALUES (?, ?, ?, ?)
        `, [supplierId, employeeId, total, note || null]);
        const receiptId = Number(receiptResult.insertId);
        for (const item of items) {
            await connection.query(`
                INSERT INTO chitietphieunhap (MaPN, MaSP, SoLuong, GiaNhap)
                VALUES (?, ?, ?, ?)
            `, [receiptId, item.MaSP, item.SoLuong, item.GiaNhap]);

            await connection.query(`
                UPDATE sanpham
                SET GiaNhap = ?,
                    SoLuongTon = SoLuongTon + ?,
                    TrangThai = CASE
                        WHEN TrangThai = 'HetHang' THEN 'ConHang'
                        ELSE TrangThai
                    END
                WHERE MaSP = ?
            `, [
                item.GiaNhap,
                item.SoLuong,
                item.MaSP
            ]);
        }

        await connection.commit();
        return receiptId;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

module.exports = {
    createReceipt,
    createSupplier,
    deleteSupplier,
    getReceiptById,
    getReceipts,
    getSuppliers,
    updateSupplier
};
