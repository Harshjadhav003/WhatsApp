const {
    getUserChats,
    searchRegisteredUsers,
    createDirectChat,
    deleteChatForUser,
} = require("../services/chat.service");
// Get All Chats
const getChats = async (req, res) => {
    try {
        const chats = await getUserChats(req.user.userId);

        return res.status(200).json({
            success: true,
            message: "Chats fetched successfully",
            chats,
        });
    } catch (error) {
        console.error("Get chats error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};

 // Search registered users
const searchUsers = async (req, res) => {
    try {
        const result = await searchRegisteredUsers(
            req.user.userId,
            req.query.search
        );

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        return res.status(200).json({
            success: true,
            users: result.users,
        });
    } catch (error) {
        console.error("Search users error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not search users",
        });
    }
};


// Create Chat

const createChat = async (req, res) => {
    try {
        const result = await createDirectChat(
            req.user.userId,
            req.body?.userId
        );

        if (result.status === 400 || result.status === 404) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        return res.status(result.status).json({
            success: true,
            message: result.message,
            chat: result.chat,
        });
    } catch (error) {
        console.error("Create chat error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};

// delete chat for user
const deleteChat = async (req, res) => {
    try {
        const result = await deleteChatForUser(
            req.params.chatId,
            req.user.userId
        );

        return res.status(result.status).json({
            success: result.status === 200,
            message: result.message,
        });
    } catch (error) {
        console.error("Delete chat error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};


module.exports = {
    getChats,
    createChat,
    deleteChat,
    searchUsers
};
