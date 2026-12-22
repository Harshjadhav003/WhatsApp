const express = require("express");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./src/routes/auth.routes");
const chatRoutes = require("./src/routes/chat.routes");
const messageRoutes = require("./src/routes/message.routes");

const app = express();


// Allowed frontend origins
const allowedOrigins = [
    "http://localhost:5173",
    "http://10.213.147.53:5173",
    "https://whatsapp-tkx0ec.amplify.app",
    "https://d2sdc6rw19dxu4.cloudfront.net"
];

// CORS middleware
app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());


// Routes
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/message", messageRoutes);

// Test Route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "WhatsApp Backend Running"
    });
});

module.exports = app;
