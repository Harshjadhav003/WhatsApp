
const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema(
    {
        url: {
            type: String,
            required: true,
        },
        publicId: {
            type: String,
            required: true,
        },
        resourceType: {
            type: String,
            enum: ["image", "raw"],
            required: true,
        },
        format: String,
        originalName: {
            type: String,
            required: true,
        },
        mimeType: {
            type: String,
            required: true,
        },
        size: {
            type: Number,
            required: true,
        },
    },
    { _id: false }
);

const messageSchema = new mongoose.Schema(
    {
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        chat: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Chat",
            required: true,
        },

        content: {
            type: String,
            trim: true,
            maxlength: 5000,
            default: "",
        },

        messageType: {
            type: String,
            enum: ["text", "image", "file"],
            default: "text",
        },

        attachment: {
            type: attachmentSchema,
            default: null,
        },

        readBy: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },

        ],

deletedFor: [
    {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
],

isDeletedForEveryone: {
    type: Boolean,
    default: false,
},

deletedAt: {
    type: Date,
    default: null,
},

    },
    {
        timestamps: true,
    }
);
messageSchema.index({ chat: 1, createdAt: -1, _id: -1 });

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
