
const express = require("express");
const multer = require("multer");

const upload = require("../middlewares/upload.middleware");
const authMiddleware = require("../middlewares/auth.middleware");

const {
    getMessages,
    sendMessage,
    uploadAttachment,
    markMessagesAsRead,
    deleteForMe,
    deleteForEveryone,
} = require("../controllers/message.controller");

const router = express.Router();

// Handle Multer upload errors
const handleUploadError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        const status =
            err.code === "LIMIT_FILE_SIZE" ? 413 : 400;

        return res.status(status).json({
            success: false,
            message:
                err.code === "LIMIT_FILE_SIZE"
                    ? "File size cannot exceed 10 MB"
                    : err.message,
        });
    }

    return res.status(400).json({
        success: false,
        message: err.message || "File upload failed",
    });
};

// Existing routes
router.get("/:chatId", authMiddleware, getMessages);

router.post("/sendMessage", authMiddleware, sendMessage);

router.patch("/:chatId/read", authMiddleware, markMessagesAsRead);

// Delete message
router.delete("/:messageId", authMiddleware, deleteForMe);

router.delete(
    "/:messageId/everyone",
    authMiddleware,
    deleteForEveryone
);

// Attachment upload route
router.post(
    "/upload",
    authMiddleware,
    upload.single("file"),
    handleUploadError,
    uploadAttachment
);

module.exports = router;
