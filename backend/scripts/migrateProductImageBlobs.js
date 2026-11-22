const db = require("../config/database");

const migrate = async () => {
    const [columns] = await db.query(`
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = 'HinhAnh'
            AND COLUMN_NAME IN ('DuLieuAnh', 'LoaiMime')
    `);
    const existingColumns = new Set(columns.map((column) => column.COLUMN_NAME));

    if (!existingColumns.has("DuLieuAnh")) {
        await db.query(
            "ALTER TABLE HinhAnh ADD COLUMN DuLieuAnh LONGBLOB NULL"
        );
        console.log("Đã thêm cột HinhAnh.DuLieuAnh.");
    }

    if (!existingColumns.has("LoaiMime")) {
        await db.query(
            "ALTER TABLE HinhAnh ADD COLUMN LoaiMime VARCHAR(32) NULL"
        );
        console.log("Đã thêm cột HinhAnh.LoaiMime.");
    }

    console.log("Migration ảnh sản phẩm hoàn tất.");
};

migrate()
    .catch((error) => {
        console.error("Không thể cập nhật cấu trúc bảng HinhAnh:", error);
        process.exitCode = 1;
    })
    .finally(() => db.end());
