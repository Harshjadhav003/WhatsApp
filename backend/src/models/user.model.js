const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        emailVerified: {
            type: Boolean,
            default: false,
        },

        emailVerificationTokenHash: {
            type: String,
            default: undefined,
        },

        emailVerificationExpiresAt: {
            type: Date,
            default: undefined,
        },

        pendingPhoneNumber: {
            type: String,
            trim: true,
            default: undefined,
        },

        phoneNumber: {
            type: String,
            trim: true,
            sparse: true,
            unique: true,
        },

        phoneVerified: {
            type: Boolean,
            default: false,
        },

        phoneOtpHash: {
            type: String,
            default: undefined,
        },

        phoneOtpExpiresAt: {
            type: Date,
            default: undefined,
        },

        phoneOtpAttempts: {
            type: Number,
            default: 0,
        },

        phoneOtpLastSentAt: {
            type: Date,
            default: undefined,
        },

        phoneLoginOtpHash: {
            type: String,
            default: undefined,
        },

        phoneLoginOtpExpiresAt: {
            type: Date,
            default: undefined,
        },

        phoneLoginOtpAttempts: {
            type: Number,
            default: 0,
        },

        phoneLoginOtpLastSentAt: {
            type: Date,
            default: undefined,
        },

        password: {
            type: String,
            required: true,
        },

        profilePic: {
            type: String,
            default: "",
        },

        about: {
            type: String,
            default: "Hey there! I am using WhatsApp.",
        },

        lastSeen: {
            type: Date,
        },
    },
    {
        timestamps: true,
    }
);

const User = mongoose.model("User", userSchema);

module.exports = User;