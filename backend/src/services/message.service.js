const Chat = require("../models/chat.model");
const Message = require("../models/message.model");

// Validate MongoDB ObjectId
const isValidChatId = (chatId) => {
    return (
        typeof chatId === "string" &&
        /^[0-9a-fA-F]{24}$/.test(chatId)
    );
};

// Get chat and verify user participation
const getAuthorizedChat = async (chatId, userId) => {
    if (!isValidChatId(chatId)) {
        return { status: 400, message: "Invalid chat ID" };
    }

    const chat = await Chat.findById(chatId);

    if (!chat) {
        return { status: 404, message: "Chat not found" };
    }

    const isParticipant = chat.participants.some(
        participant => participant.toString() === userId
    );

    if (!isParticipant) {
        return {
            status: 403,
            message: "You are not a participant of this chat"
        };
    }

    return { chat };
};

// Fetch messages
const getChatMessages = async (chatId, userId) => {
    const result = await getAuthorizedChat(chatId, userId);

    if (result.status) return result;

    const messages = await Message.find({ chat: chatId })
        .sort({ createdAt: 1 })
        .populate("sender", "name email");

    return { messages };
};

// Create and save a message

const createChatMessage = async (
    chatId,
    userId,
    content,
    attachment = null
) => {
    const result = await getAuthorizedChat(chatId, userId);

    if (result.status) return result;

    const messageContent =
        typeof content === "string" ? content.trim() : "";

    if (messageContent.length > 5000) {
        return {
            status: 400,
            message: "Message cannot exceed 5000 characters",
        };
    }

    let messageType = "text";

    if (attachment) {
        const isImage = attachment.resourceType === "image";
        const isRaw = attachment.resourceType === "raw";

        if (
            !attachment.url ||
            !attachment.publicId ||
            !attachment.originalName ||
            !attachment.mimeType ||
            !Number.isFinite(attachment.size) ||
            attachment.size <= 0 ||
            (!isImage && !isRaw)
        ) {
            return {
                status: 400,
                message: "Invalid attachment details",
            };
        }

        messageType = isImage ? "image" : "file";
    } else if (!messageContent) {
        return {
            status: 400,
            message: "Message content is required",
        };
    }

    const message = await Message.create({
        sender: userId,
        chat: chatId,
        content: messageContent,
        messageType,
        attachment,
    });

    result.chat.latestMessage = message._id;
    await result.chat.save();

    const populatedMessage = await Message.findById(message._id)
        .populate("sender", "name email");

    const recipient = result.chat.participants.find(
        participant => participant.toString() !== userId
    );

    return {
        message,
        populatedMessage,
        recipientId: recipient ? recipient.toString() : null,
    };
};


// Mark incoming messages as read
const markChatMessagesAsRead = async (chatId, userId) => {
    const result = await getAuthorizedChat(chatId, userId);

    if (result.status) return result;

    const unreadMessages = await Message.find({
        chat: chatId,
        sender: { $ne: userId },
        readBy: { $ne: userId }
    }).select("_id");

    if (unreadMessages.length === 0) {
        return {
            noUnreadMessages: true,
            modifiedCount: 0
        };
    }

    const messageIds = unreadMessages.map(message => message._id);

    await Message.updateMany(
        { _id: { $in: messageIds } },
        { $addToSet: { readBy: userId } }
    );

    return {
        chat: result.chat,
        messageIds,
        modifiedCount: unreadMessages.length
    };
};

module.exports = {
    getChatMessages,
    createChatMessage,
    markChatMessagesAsRead
};