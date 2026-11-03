require("dotenv").config();

const db = require("../config/database");

const brands = ["Dell", "HP", "ASUS", "Lenovo", "Apple", "Acer", "MSI"];
const categories = ["Ultrabook", "Gaming", "Doanh nhân"];

const seedCatalog = async () => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        for (const brandName of brands) {
            const [existingBrands] = await connection.query(
                "SELECT MaHang FROM Hang WHERE TenHang = ? LIMIT 1",
                [brandName]
            );
            let brandId = existingBrands[0]?.MaHang;

            if (!brandId) {
                const [result] = await connection.query(
                    "INSERT INTO Hang (TenHang) VALUES (?)",
                    [brandName]
                );
                brandId = result.insertId;
            }

            for (const categoryName of categories) {
                const [existingCategories] = await connection.query(
                    "SELECT MaDM FROM DanhMuc WHERE MaHang = ? AND TenDM = ? LIMIT 1",
                    [brandId, categoryName]
                );

                if (existingCategories.length === 0) {
                    await connection.query(
                        "INSERT INTO DanhMuc (MaHang, TenDM) VALUES (?, ?)",
                        [brandId, categoryName]
                    );
                }
            }
        }

        await connection.commit();
        console.log("Đã đảm bảo dữ liệu hãng và danh mục mẫu trong database.");
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
        await db.end();
    }
};

seedCatalog().catch((error) => {
    console.error("Không thể tạo dữ liệu hãng và danh mục:", error.message);
    process.exitCode = 1;
});
