const multer = require("multer");

const allowedMimeTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp"
]);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        files: 8,
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        if (!allowedMimeTypes.has(file.mimetype)) {
            const error = new Error("Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP");
            error.code = "UNSUPPORTED_IMAGE_TYPE";
            callback(error);
            return;
        }

        callback(null, true);
    }
});

const uploadProductImages = (req, res, next) => {
    upload.array("images", 8)(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        if (error instanceof multer.MulterError) {
            const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
            res.status(status).json({
                success: false,
                message: error.code === "LIMIT_FILE_SIZE"
                    ? "Mỗi ảnh không được vượt quá 5 MB"
                    : "Tối đa 8 ảnh cho mỗi lần tải lên"
            });
            return;
        }

        if (error.code === "UNSUPPORTED_IMAGE_TYPE") {
            res.status(400).json({
                success: false,
                message: error.message
            });
            return;
        }

        next(error);
    });
};

module.exports = { uploadProductImages };
