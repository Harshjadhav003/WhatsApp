
const path = require("path");

const allowedTypes = {
    "image/jpeg": [".jpg", ".jpeg"],
    "image/png": [".png"],
    "image/webp": [".webp"],
    "application/pdf": [".pdf"],
    "application/msword": [".doc"],
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    "text/plain": [".txt"],
};

const validateUploadedFile = async (file) => {
    if (!file || !file.buffer) {
        return { valid: false, message: "No file uploaded" };
    }

    const extension = path
        .extname(file.originalname)
        .toLowerCase();

    const allowedExtensions = allowedTypes[file.mimetype];

    if (!allowedExtensions || !allowedExtensions.includes(extension)) {
        return {
            valid: false,
            message: "Unsupported file type",
        };
    }

    // Plain text files don't have a fixed magic signature.
    if (file.mimetype === "text/plain") {
        const text = file.buffer.toString("utf8");

        if (
            text.includes("\uFFFD") ||
            file.buffer.includes(0)
        ) {
            return {
                valid: false,
                message: "Invalid text file",
            };
        }

        return { valid: true };
    }

    // file-type v22 is ESM; dynamically import inside async function.
    const { fileTypeFromBuffer } = await import("file-type");
    const detected = await fileTypeFromBuffer(file.buffer);

    if (file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        const isZip = detected?.mime === "application/zip";
        const hasWordDocument = file.buffer.includes(
            Buffer.from("word/document.xml")
        );

        if (isZip && hasWordDocument) {
            return { valid: true };
        }
    }

    if (
        !detected ||
        detected.mime !== file.mimetype
    ) {
        return {
            valid: false,
            message: "File content does not match its declared type",
        };
    }

    return { valid: true };
};

module.exports = { validateUploadedFile };
