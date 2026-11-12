require("dotenv").config();

const { Server } = require("socket.io");
const http = require("http");

const connectDB = require("./src/database/db.js");
const app = require("./app.js");
const initializeSocket = require("./src/sockets/socket.js");

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
    },
});

app.set("io", io);

// Register Socket.IO authentication and event handlers
initializeSocket(io);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    server.listen(PORT, () => {
        console.log(`Server running on ${PORT}`);
    });
});