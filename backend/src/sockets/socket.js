const jwt = require("jsonwebtoken");

const onlineUsers = new Map();

const initializeSocket = (io) => {
    // Authenticate socket connections using JWT
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.user = decoded;
            next();
        } catch (error) {
            next(new Error("Authentication error"));
        }
    });

    // Handle authenticated connections
    io.on("connection", (socket) => {
        const userId = socket.user.userId;

        console.log("New socket connected:", socket.id);
        console.log("Authenticated user:", userId);

        // Join the user's personal room
        socket.join(userId);

        // Send the current online users to the newly connected user
        socket.emit("onlineUsers", Array.from(onlineUsers.keys()));

        // Track active sockets for this user
        let userSockets = onlineUsers.get(userId);

        if (!userSockets) {
            userSockets = new Set();
            onlineUsers.set(userId, userSockets);
        }

        const wasOffline = userSockets.size === 0;
        userSockets.add(socket.id);

        // Send the current online users to the newly connected user
        socket.emit("onlineUsers", Array.from(onlineUsers.keys()));
        // Notify others when the user first comes online
        if (wasOffline) {
            socket.broadcast.emit("userOnline", { userId });
            console.log("User is online:", userId);
        }

        // Existing test event
        socket.on("test-message", (data) => {
            io.to(userId).emit("newMessage", data);
        });

        // Handle disconnection
        socket.on("disconnect", () => {
            const sockets = onlineUsers.get(userId);

            if (!sockets) return;

            sockets.delete(socket.id);

            // Mark offline only after the last socket disconnects
            if (sockets.size === 0) {
                onlineUsers.delete(userId);

                socket.broadcast.emit("userOffline", { userId });
                console.log("User is offline:", userId);
            }
        });
    });
};

module.exports = initializeSocket;