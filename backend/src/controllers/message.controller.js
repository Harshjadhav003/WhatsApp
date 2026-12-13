const {
    getChatMessages,
    createChatMessage,
    markChatMessagesAsRead,
    deleteMessageForUser,
    deleteMessageForEveryone,
} = require("../services/message.service");
const {
    uploadChatAttachment,
} = require("../services/attachment.service");

const {
    deleteUploadedFile,
} = require("../services/file-upload.service");
// Fetch messages

// Fetch messages with cursor-based pagination
const getMessages = async (req, res) => {
    try {
        const { beforeCreatedAt, beforeId } = req.query;

        let before = null;

        // Both cursor values must be provided together
        if (beforeCreatedAt || beforeId) {
            if (!beforeCreatedAt || !beforeId) {
                return res.status(400).json({
                    success: false,
                    message: "Both cursor parameters are required",
                });
            }

            const cursorDate = new Date(beforeCreatedAt);

            const isValidDate =
                !Number.isNaN(cursorDate.getTime());

            const isValidId =
                /^[0-9a-fA-F]{24}$/.test(beforeId);

            if (!isValidDate || !isValidId) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid pagination cursor",
                });
            }

            before = {
                createdAt: cursorDate,
                id: beforeId,
            };
        }

        const result = await getChatMessages(
            req.params.chatId,
            req.user.userId,
            before,
            30
        );

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Messages fetched successfully",
            messages: result.messages,
            hasMore: result.hasMore,
            nextCursor: result.nextCursor,
        });
    } catch (error) {
        console.error("Get messages error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};


// Send message
const sendMessage = async (req, res) => {
    try {
        const { chatId, content } = req.body;

        const result = await createChatMessage(
            chatId,
            req.user.userId,
            content
        );

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        // Notify recipient through Socket.IO
        const io = req.app.get("io");

        if (io && result.recipientId) {
            io.to(result.recipientId).emit(
                "newMessage",
                result.populatedMessage
            );
        }

        return res.status(201).json({
            success: true,
            message: "Message sent successfully",
            data: result.message,
        });
    } catch (error) {
        console.error("Send message error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};

const uploadAttachment = async (req, res) => {
    try {
        const { chatId, caption } = req.body;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a file",
            });
        }

        const result = await uploadChatAttachment(
            chatId,
            req.user.userId,
            req.file,
            caption
        );

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        const io = req.app.get("io");

        if (io && result.recipientId) {
            io.to(result.recipientId).emit(
                "newMessage",
                result.populatedMessage
            );
        }

        return res.status(201).json({
            success: true,
            message: "Attachment sent successfully",
            data: result.message,
        });
    } catch (error) {
        console.error("Upload attachment error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};


// Mark messages as read
const markMessagesAsRead = async (req, res) => {
    try {
        const chatId = req.params.chatId;
        const userId = req.user.userId;

        const result = await markChatMessagesAsRead(chatId, userId);

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        if (result.noUnreadMessages) {
            return res.status(200).json({
                success: true,
                message: "No unread messages",
                modifiedCount: 0,
            });
        }

        // Notify other participants about read receipts
        const io = req.app.get("io");

        if (io) {
            const otherParticipants = result.chat.participants.filter(
                participant => participant.toString() !== userId
            );

            otherParticipants.forEach(participant => {
                io.to(participant.toString()).emit("messagesRead", {
                    chatId,
                    readBy: userId,
                    messageIds: result.messageIds,
                });
            });
        }

        return res.status(200).json({
            success: true,
            message: "Messages marked as read",
            modifiedCount: result.modifiedCount,
        });
    } catch (error) {
        console.error("Mark messages as read error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};


const deleteForMe = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.userId;

        const result = await deleteMessageForUser(
            messageId,
            userId
        );

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        const io = req.app.get("io");

        if (io) {
            io.to(userId).emit("messageDeleted", {
                messageId: result.messageId,
                chatId: result.chatId,
                mode: "forMe",
                deletedBy: userId,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Message deleted for you",
            data: result,
        });
    } catch (error) {
        console.error("Delete message for me error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};


const deleteForEveryone = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.userId;

        const result = await deleteMessageForEveryone(
            messageId,
            userId
        );

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        // Clean up the Cloudinary attachment if one existed
        if (result.attachment) {
            try {
                await deleteUploadedFile(
                    result.attachment.publicId,
                    result.attachment.resourceType
                );
            } catch (cleanupError) {
                console.error(
                    "Cloudinary deletion error:",
                    cleanupError.message
                );
            }
        }

      const io = req.app.get("io");

if (io) {
    result.participants.forEach(participantId => {
        io.to(participantId).emit("messageDeleted", {
            messageId: result.messageId,
            chatId: result.chatId,
            mode: "forEveryone",
            deletedBy: userId,
        });
    });
}

        return res.status(200).json({
            success: true,
            message: "Message deleted for everyone",
            data: result,
        });
    } catch (error) {
        console.error(
            "Delete message for everyone error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};


module.exports = {
    getMessages,
    sendMessage,
    markMessagesAsRead,
    uploadAttachment,
    deleteForMe,
    deleteForEveryone,
};