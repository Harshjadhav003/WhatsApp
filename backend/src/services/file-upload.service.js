
const cloudinary = require("../config/cloudinary");

const uploadFile = (file) => {
    return new Promise((resolve, reject) => {
        const isImage = file.mimetype.startsWith("image/");

        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "whatsapp/media",
                resource_type: isImage ? "image" : "raw",
                upload_preset: "WhatsApp",
                use_filename: true,
                unique_filename: true,
            },
            (error, result) => {
                if (error) {
                    console.error("Cloudinary upload error:", {
                        status: error.http_code,
                        message: error.message,
                    });

                    return reject(error);
                }

                resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                    resourceType: result.resource_type,
                    format: result.format,
                    originalName: file.originalname,
                    mimeType: file.mimetype,
                    size: file.size,
                });
            }
        );

        uploadStream.end(file.buffer);
    });
};

const deleteUploadedFile = async (publicId, resourceType) => {
    return cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
    });
};

module.exports = {
    uploadFile,
    deleteUploadedFile,
};
