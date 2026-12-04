const db = require("../config/database");
const crypto = require("crypto");
const productReviewModel = require("./productReviewModel");
const {
    ensureColorTables,
    listColorOptions,
    syncColorOptions,
} = require("./productColorModel");

const imageUrlSql = (imageAlias, productAlias) => `
    CASE
        WHEN ${imageAlias}.DuLieuAnh IS NOT NULL
            THEN CONCAT('/api/products/', ${productAlias}.MaSP, '/images/', ${imageAlias}.MaHA)
        ELSE ${imageAlias}.DuongDan
    END
`;

let imageOrderColumnReady;

const ensureImageOrderColumn = () => {
    if (!imageOrderColumnReady) {
        imageOrderColumnReady = (async () => {
            const [columns] = await db.query(`
                SELECT COLUMN_NAME
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                    AND TABLE_NAME = 'HinhAnh'
                    AND COLUMN_NAME = 'ThuTuAnh'
                LIMIT 1
            `);
            if (!columns.length) {
                await db.query(
                    "ALTER TABLE HinhAnh ADD COLUMN ThuTuAnh INT UNSIGNED NOT NULL DEFAULT 0",
                );
            }
        })().catch((error) => {
            imageOrderColumnReady = undefined;
            throw error;
        });
    }
    return imageOrderColumnReady;
};

const applyImageOrder = async (connection, productId, imageRefs, uploadedImageUrls) => {
    const [images] = await connection.query(
        `SELECT MaHA, DuongDan
        FROM HinhAnh
        WHERE MaSP = ?
        ORDER BY LaAnhChinh DESC, ThuTuAnh ASC, MaHA ASC`,
        [productId],
    );
    await connection.query(
        "UPDATE HinhAnh SET LaAnhChinh = 0, ThuTuAnh = 0 WHERE MaSP = ?",
        [productId],
    );
    const orderedIds = [];
    if (imageRefs.length === 0) {
        orderedIds.push(...images.map((image) => Number(image.MaHA)));
    }
    for (const reference of imageRefs) {
        const uploadMatch = reference.match(/^upload:(\d+)$/);
        const resolvedUrl = uploadMatch
            ? uploadedImageUrls[Number(uploadMatch[1])]
            : reference;
        if (!resolvedUrl) continue;

        const blobMatch = resolvedUrl.match(/\/api\/products\/(\d+)\/images\/(\d+)$/);
        const image = blobMatch && Number(blobMatch[1]) === Number(productId)
            ? images.find((item) => Number(item.MaHA) === Number(blobMatch[2]))
            : images.find((item) => item.DuongDan === resolvedUrl);
        if (image && !orderedIds.includes(Number(image.MaHA))) {
            orderedIds.push(Number(image.MaHA));
        }
    }

    for (const [index, imageId] of orderedIds.entries()) {
        await connection.query(
            "UPDATE HinhAnh SET LaAnhChinh = ?, ThuTuAnh = ? WHERE MaSP = ? AND MaHA = ?",
            [index === 0 ? 1 : 0, index, productId, imageId],
        );
    }
};

// Lấy tất cả sản phẩm
const getAllProducts = async () => {
    await ensureColorTables();
    await ensureImageOrderColumn();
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
                SELECT ${imageUrlSql("ha", "sp")}
                FROM HinhAnh ha
                WHERE ha.MaSP = sp.MaSP
                ORDER BY ha.LaAnhChinh DESC, ha.ThuTuAnh ASC, ha.MaHA ASC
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
    await ensureColorTables();
    await ensureImageOrderColumn();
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
                SELECT ${imageUrlSql("ha", "sp")}
                FROM HinhAnh ha
                WHERE ha.MaSP = sp.MaSP
                ORDER BY ha.LaAnhChinh DESC, ha.ThuTuAnh ASC, ha.MaHA ASC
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
    await ensureColorTables();
    await ensureImageOrderColumn();
    const [rows] = await db.query(`
        SELECT
            sp.*,
            h.TenHang,
            dm.TenDM,
            (
                SELECT ${imageUrlSql("ha", "sp")}
                FROM HinhAnh ha
                WHERE ha.MaSP = sp.MaSP
                ORDER BY ha.LaAnhChinh DESC, ha.ThuTuAnh ASC, ha.MaHA ASC
                LIMIT 1
            ) AS AnhChinh
        FROM SanPham sp
        INNER JOIN Hang h ON sp.MaHang = h.MaHang
        INNER JOIN DanhMuc dm ON sp.MaDM = dm.MaDM
        WHERE sp.MaSP = ?
    `, [id]);

    if (!rows[0]) {
        return null;
    }

    const [images] = await db.query(`
        SELECT ${imageUrlSql("ha", "sp")} AS DuongDan
        FROM HinhAnh ha
        JOIN SanPham sp ON sp.MaSP = ha.MaSP
        WHERE ha.MaSP = ?
        ORDER BY ha.LaAnhChinh DESC, ha.ThuTuAnh ASC, ha.MaHA ASC
    `, [id]);

    return {
        ...rows[0],
        DanhSachAnh: images.map((image) => image.DuongDan),
        MauSac: await listColorOptions(id)
    };
};

const getProductImage = async (productId, imageId) => {
    const [rows] = await db.query(`
        SELECT DuLieuAnh, LoaiMime
        FROM HinhAnh
        WHERE MaSP = ? AND MaHA = ? AND DuLieuAnh IS NOT NULL
    `, [productId, imageId]);

    return rows[0] || null;
};

// Thêm sản phẩm
const createProduct = async (productData, files = []) => {
    await ensureColorTables();
    await ensureImageOrderColumn();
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
            DuongDanAnh,
            DanhSachAnh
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

        const imagePaths = Array.isArray(DanhSachAnh)
            ? [...new Set(DanhSachAnh.map((image) => image.trim()).filter(Boolean))]
            : DuongDanAnh
                ? [DuongDanAnh]
                : [];

        for (const [index, image] of imagePaths.entries()) {
            if (/^upload:\d+$/.test(image)) continue;
            await connection.query(
                "INSERT INTO HinhAnh (MaSP, DuongDan, LaAnhChinh) VALUES (?, ?, ?)",
                [maSP, image, index === 0 ? 1 : 0]
            );
        }

        const uploadedImageUrls = [];
        for (const [index, file] of files.entries()) {
            const [imageResult] = await connection.query(`
                INSERT INTO HinhAnh
                    (MaSP, DuongDan, LaAnhChinh, DuLieuAnh, LoaiMime)
                VALUES (?, ?, ?, ?, ?)
            `, [
                maSP,
                `mysql:product-image/${crypto.randomUUID()}`,
                imagePaths.length === 0 && index === 0 ? 1 : 0,
                file.buffer,
                file.mimetype
            ]);
            uploadedImageUrls.push(`/api/products/${maSP}/images/${imageResult.insertId}`);
        }
        await applyImageOrder(connection, maSP, imagePaths, uploadedImageUrls);
        await syncColorOptions(connection, maSP, productData.MauSac || [], uploadedImageUrls);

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

const getImagePaths = (productData) => {
    const paths = Array.isArray(productData.DanhSachAnh)
        ? productData.DanhSachAnh
        : productData.DuongDanAnh
            ? [productData.DuongDanAnh]
            : [];

    return [...new Set(paths.map((image) => image.trim()).filter(Boolean))];
};

const updateProduct = async (id, productData, files = []) => {
    await ensureColorTables();
    await ensureImageOrderColumn();
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();
        const [existingProducts] = await connection.query(
            "SELECT MaSP, SoLuongTon, TrangThai FROM SanPham WHERE MaSP = ? FOR UPDATE",
            [id]
        );
        if (existingProducts.length === 0) {
            await connection.rollback();
            return null;
        }
        const existingProduct = existingProducts[0];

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
            TrangThai
        } = productData;

        await connection.query(`
            UPDATE SanPham
            SET MaSKU = ?, MaHang = ?, MaDM = ?, TenSP = ?, MoTa = ?,
                GiaNhap = ?, GiaBan = ?, GiaCu = ?, SoLuongTon = ?,
                BaoHanh = ?, TrangThai = ?
            WHERE MaSP = ?
        `, [
            MaSKU,
            MaHang,
            MaDM,
            TenSP,
            MoTa || null,
            GiaNhap !== undefined ? GiaNhap : existingProduct.GiaNhap,
            GiaBan,
            GiaCu || null,
            productData.SoLuongTon !== undefined
                ? productData.SoLuongTon
                : existingProduct.SoLuongTon,
            BaoHanh || null,
            productData.TrangThai !== undefined
                ? productData.TrangThai
                : existingProduct.TrangThai,
            id
        ]);

        const imagePaths = getImagePaths(productData);
        const [existingImages] = await connection.query(`
            SELECT MaHA, DuongDan
            FROM HinhAnh
            WHERE MaSP = ?
        `, [id]);
        const imagesById = new Map(
            existingImages.map((image) => [image.MaHA, image])
        );
        const preservedIds = new Set();
        const variantImageUrls = (productData.MauSac || [])
            .map((option) => option.Anh)
            .filter((image) => typeof image === "string" && !image.startsWith("upload:"));
        for (const image of variantImageUrls) {
            const blobMatch = image.match(/\/api\/products\/(\d+)\/images\/(\d+)$/);
            const existing = blobMatch && Number(blobMatch[1]) === Number(id)
                ? imagesById.get(Number(blobMatch[2]))
                : existingImages.find((item) => item.DuongDan === image);
            if (existing) preservedIds.add(existing.MaHA);
        }
        const orderedImages = imagePaths.map((image) => {
            if (/^upload:\d+$/.test(image)) {
                return { upload: Number(image.slice("upload:".length)) };
            }
            const blobMatch = image.match(/\/api\/products\/(\d+)\/images\/(\d+)$/);
            const existing = blobMatch && Number(blobMatch[1]) === Number(id)
                ? imagesById.get(Number(blobMatch[2]))
                : existingImages.find((item) => item.DuongDan === image);

            if (existing) {
                preservedIds.add(existing.MaHA);
                return { id: existing.MaHA };
            }

            return { url: image };
        });

        const idsToRemove = existingImages
            .filter((image) => !preservedIds.has(image.MaHA))
            .map((image) => image.MaHA);
        if (idsToRemove.length > 0) {
            await connection.query(
                `DELETE FROM HinhAnh WHERE MaSP = ? AND MaHA IN (${idsToRemove.map(() => "?").join(",")})`,
                [id, ...idsToRemove]
            );
        }
        let hasPrimaryImage = false;
        for (const image of orderedImages) {
            if (image.upload !== undefined) continue;
            if (image.id !== undefined) {
                hasPrimaryImage = true;
                continue;
            }

            await connection.query(
                "INSERT INTO HinhAnh (MaSP, DuongDan, LaAnhChinh) VALUES (?, ?, ?)",
                [id, image.url, hasPrimaryImage ? 0 : 1]
            );
            hasPrimaryImage = true;
        }

        const uploadedImageUrls = [];
        for (const file of files) {
            const [imageResult] = await connection.query(`
                INSERT INTO HinhAnh
                    (MaSP, DuongDan, LaAnhChinh, DuLieuAnh, LoaiMime)
                VALUES (?, ?, ?, ?, ?)
            `, [
                id,
                `mysql:product-image/${crypto.randomUUID()}`,
                hasPrimaryImage ? 0 : 1,
                file.buffer,
                file.mimetype
            ]);
            uploadedImageUrls.push(`/api/products/${id}/images/${imageResult.insertId}`);
            hasPrimaryImage = true;
        }
        await applyImageOrder(connection, id, imagePaths, uploadedImageUrls);
        if (productData.MauSac !== undefined) {
            await syncColorOptions(
                connection,
                id,
                productData.MauSac,
                uploadedImageUrls,
            );
        }

        const [products] = await connection.query(`
            SELECT sp.*, h.TenHang, dm.TenDM,
                (
                    SELECT ${imageUrlSql("ha", "sp")}
                    FROM HinhAnh ha
                    WHERE ha.MaSP = sp.MaSP
                    ORDER BY ha.LaAnhChinh DESC, ha.ThuTuAnh ASC, ha.MaHA ASC
                    LIMIT 1
                ) AS AnhChinh
            FROM SanPham sp
            INNER JOIN Hang h ON sp.MaHang = h.MaHang
            INNER JOIN DanhMuc dm ON sp.MaDM = dm.MaDM
            WHERE sp.MaSP = ?
        `, [id]);
        const [images] = await connection.query(`
            SELECT ${imageUrlSql("ha", "sp")} AS DuongDan
            FROM HinhAnh ha
            JOIN SanPham sp ON sp.MaSP = ha.MaSP
            WHERE ha.MaSP = ?
            ORDER BY ha.LaAnhChinh DESC, ha.ThuTuAnh ASC, ha.MaHA ASC
        `, [id]);

        await connection.commit();
        return {
            ...products[0],
            DanhSachAnh: images.map((image) => image.DuongDan),
            MauSac: await listColorOptions(id, connection)
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const updateInventory = async (id, stock, status) => {
    const [result] = await db.query(`
        UPDATE SanPham
        SET SoLuongTon = ?, TrangThai = ?
        WHERE MaSP = ?
    `, [stock, status, id]);

    return result.affectedRows > 0;
};

const deleteProduct = async (id) => {
    await ensureColorTables();
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await connection.query(
            "DELETE FROM SanPhamMauSac WHERE MaSP = ?",
            [id]
        );
        await connection.query(
            "DELETE FROM HinhAnh WHERE MaSP = ?",
            [id]
        );
        await productReviewModel.deleteReviewsForProduct(connection, id);
        const [result] = await connection.query(
            "DELETE FROM SanPham WHERE MaSP = ?",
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
    getAllProducts,
    getFeaturedProducts,
    getProductById,
    getProductImage,
    createProduct,
    updateProduct,
    updateInventory,
    deleteProduct
};