
const Chat = require("../models/chat.model");

const {
    validateUploadedFile,
} = require("../utils/file-validation.utils");

const {
    uploadFile,
    deleteUploadedFile,
} = require("./file-upload.service");

const {
    createChatMessage,
} = require("./message.service");

const uploadChatAttachment = async (
    chatId,
    userId,
    file,
    caption = ""
) => {
    // 1. Validate chat ID
    if (
        typeof chatId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(chatId)
    ) {
        return {
            status: 400,
            message: "Invalid chat ID",
        };
    }

    // 2. Verify chat exists
    const chat = await Chat.findById(chatId);

    if (!chat) {
        return {
            status: 404,
            message: "Chat not found",
        };
    }

    // 3. Verify user is a participant BEFORE uploading
    const isParticipant = chat.participants.some(
        participant => participant.toString() === userId
    );

    if (!isParticipant) {
        return {
            status: 403,
            message: "You are not a participant of this chat",
        };
    }

    // 4. Validate caption
    if (
        typeof caption !== "string" ||
        caption.trim().length > 5000
    ) {
        return {
            status: 400,
            message: "Caption cannot exceed 5000 characters",
        };
    }

    // 5. Validate actual file content
    const validation = await validateUploadedFile(file);

    if (!validation.valid) {
        return {
            status: 400,
            message: validation.message,
        };
    }

    // 6. Upload to Cloudinary
    const attachment = await uploadFile(file);

    try {
        // 7. Save message in MongoDB
        const result = await createChatMessage(
            chatId,
            userId,
            caption,
            attachment
        );

        if (result.status) {
            await deleteUploadedFile(
                attachment.publicId,
                attachment.resourceType
            );

            return result;
        }

        return result;
    } catch (error) {
        // 8. Remove Cloudinary file if message saving fails
        try {
            await deleteUploadedFile(
                attachment.publicId,
                attachment.resourceType
            );
        } catch (cleanupError) {
            console.error(
                "Cloudinary cleanup error:",
                cleanupError.message
            );
        }

        throw error;
    }
};

module.exports = {
    uploadChatAttachment,
};
