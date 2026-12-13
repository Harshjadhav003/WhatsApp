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

    // Prevent access to a chat deleted by the current user
    const isDeletedForUser = (chat.deletedFor || []).some(
        deletedUserId => deletedUserId.toString() === userId
    );

    if (isDeletedForUser) {
        return {
            status: 404,
            message: "Chat not found"
        };
    }

    return { chat };
};


const getChatForSending = async (chatId, userId) => {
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



// Fetch messages using cursor-based pagination

const getChatMessages = async (
    chatId,
    userId,
    before = null,
    limit = 30
) => {
    const result = await getAuthorizedChat(chatId, userId);

    if (result.status) return result;

    const query = {
        chat: chatId,
        deletedFor: { $ne: userId },
    };

    // Fetch messages older than the cursor
    if (before) {
        query.$or = [
            { createdAt: { $lt: before.createdAt } },
            {
                createdAt: before.createdAt,
                _id: { $lt: before.id },
            },
        ];
    }

    const messages = await Message.find(query)
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit + 1)
        .populate("sender", "name email");

    const hasMore = messages.length > limit;

    if (hasMore) {
        messages.pop();
    }

    messages.reverse();

    const nextCursor = messages.length > 0
        ? {
            createdAt: messages[0].createdAt,
            id: messages[0]._id,
        }
        : null;

    return {
        messages,
        hasMore,
        nextCursor,
    };
};


// Create and save a message
const createChatMessage = async (
    chatId,
    userId,
    content,
    attachment = null
) => {
   const result = await getChatForSending(chatId, userId);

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

    // Find the recipient
    const recipient = result.chat.participants.find(
        participant => participant.toString() !== userId
    );

    // Update latest message and restore recipient's chat visibility
    result.chat.latestMessage = message._id;

    if (recipient) {
        result.chat.deletedFor = result.chat.deletedFor.filter(
            deletedUserId =>
                deletedUserId.toString() !== recipient.toString()
        );
    }

    await result.chat.save();

    const populatedMessage = await Message.findById(message._id)
        .populate("sender", "name email");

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


// Delete a message only for the current user
const deleteMessageForUser = async (messageId, userId) => {
    if (
        typeof messageId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(messageId)
    ) {
        return {
            status: 400,
            message: "Invalid message ID",
        };
    }

    const message = await Message.findById(messageId);

    if (!message) {
        return {
            status: 404,
            message: "Message not found",
        };
    }

    const chatResult = await getChatForSending(
        message.chat.toString(),
        userId
    );

    if (chatResult.status) return chatResult;

    if (message.isDeletedForEveryone) {
        return {
            status: 400,
            message: "Message has already been deleted for everyone",
        };
    }

    await Message.updateOne(
        { _id: messageId },
        { $addToSet: { deletedFor: userId } }
    );

    return {
        messageId,
        chatId: message.chat.toString(),
    };
};


// Delete a message for everyone
const deleteMessageForEveryone = async (messageId, userId) => {
    if (
        typeof messageId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(messageId)
    ) {
        return {
            status: 400,
            message: "Invalid message ID",
        };
    }

    const message = await Message.findById(messageId);

    if (!message) {
        return {
            status: 404,
            message: "Message not found",
        };
    }

    const chatResult = await getChatForSending(
        message.chat.toString(),
        userId
    );

    if (chatResult.status) return chatResult;

    if (message.sender.toString() !== userId) {
        return {
            status: 403,
            message: "Only the sender can delete this message for everyone",
        };
    }

    if (message.isDeletedForEveryone) {
        return {
            status: 400,
            message: "Message has already been deleted for everyone",
        };
    }

    const attachment = message.attachment
        ? {
            publicId: message.attachment.publicId,
            resourceType: message.attachment.resourceType,
        }
        : null;

    message.isDeletedForEveryone = true;
    message.deletedAt = new Date();
    message.content = "";
    message.messageType = "text";
    message.attachment = null;

    await message.save();

   return {
    messageId: message._id.toString(),
    chatId: message.chat.toString(),
    participants: chatResult.chat.participants.map(
        participant => participant.toString()
    ),
    attachment,
};
};


module.exports = {
    getChatMessages,
    createChatMessage,
    markChatMessagesAsRead,
    deleteMessageForUser,
    deleteMessageForEveryone,
};
