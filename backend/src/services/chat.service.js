const User = require("../models/user.model");
const Chat = require("../models/chat.model");

// Fetch all chats for a user
const getUserChats = async (userId) => {
    return await Chat.find({
        participants: userId,
        deletedFor: { $ne: userId },
    })
        .populate("participants", "name email")
        .populate({
            path: "latestMessage",
            populate: {
                path: "sender",
                select: "name email",
            },
        })
        .sort({ updatedAt: -1 });
};

// Search registered users
const searchRegisteredUsers = async (currentUserId, rawQuery) => {
    const query =
        typeof rawQuery === "string" ? rawQuery.trim() : "";

    if (query.length < 2) {
        return { users: [] };
    }

    if (query.length > 50) {
        return {
            status: 400,
            message: "Search query is too long",
        };
    }

    // Escape regex special characters to prevent regex injection.
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const users = await User.find({
        _id: { $ne: currentUserId },
        $or: [
            { name: { $regex: escapedQuery, $options: "i" } },
            { email: { $regex: escapedQuery, $options: "i" } },
        ],
    })
        .select("name email profilePic about")
        .limit(20);

    return { users };
};

// Create or retrieve a one-to-one chat
const createDirectChat = async (currentUserId, targetUserId) => {
    if (
        typeof targetUserId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(targetUserId)
    ) {
        return {
            status: 400,
            message: "Valid user ID is required",
        };
    }

    const normalizedCurrentUserId = currentUserId.toString().toLowerCase();
    const normalizedTargetUserId = targetUserId.toLowerCase();

    if (normalizedCurrentUserId === normalizedTargetUserId) {
        return {
            status: 400,
            message: "You cannot create a chat with yourself",
        };
    }

    const user = await User.findById(normalizedTargetUserId);

    if (!user) {
        return {
            status: 404,
            message: "User not found",
        };
    }

    const directChatKey = [
        normalizedCurrentUserId,
        normalizedTargetUserId,
    ].sort().join("_");

    try {
        const existingChat = await Chat.findOne({
            directChatKey,
            isGroupChat: false,
        }).populate("participants", "name email");

        if (existingChat) {
            return {
                status: 200,
                message: "Chat already exists",
                chat: existingChat,
            };
        }

        const chat = await Chat.create({
            participants: [
                normalizedCurrentUserId,
                normalizedTargetUserId,
            ],
            isGroupChat: false,
            directChatKey,
        });

        await chat.populate("participants", "name email");

        return {
            status: 201,
            message: "Chat created successfully",
            chat,
        };
    } catch (error) {
        // Handle simultaneous requests creating the same direct chat.
        if (error.code === 11000) {
            const existingChat = await Chat.findOne({
                directChatKey,
                isGroupChat: false,
            }).populate("participants", "name email");

            if (existingChat) {
                return {
                    status: 200,
                    message: "Chat already exists",
                    chat: existingChat,
                };
            }
        }

        throw error;
    }
};
const deleteChatForUser = async (chatId, userId) => {
    if (!/^[0-9a-fA-F]{24}$/.test(chatId)) {
        return {
            status: 400,
            message: "Invalid chat ID",
        };
    }

    const chat = await Chat.findOneAndUpdate(
        {
            _id: chatId,
            participants: userId,
        },
        {
            $addToSet: { deletedFor: userId },
        },
        { new: true }
    );

    if (!chat) {
        return {
            status: 404,
            message: "Chat not found",
        };
    }

    return {
        status: 200,
        message: "Chat deleted successfully",
    };
};
module.exports = {
    getUserChats,
    searchRegisteredUsers,
    createDirectChat,
    deleteChatForUser,
};