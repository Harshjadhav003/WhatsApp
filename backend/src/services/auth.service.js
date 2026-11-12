const User = require("../models/user.model");
const { generateToken } = require("../utils/token.utils");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { sendVerificationEmail } = require("./email.service");

const registerUser = async ({ name, email, password }) => {
    const normalizedEmail =
        typeof email === "string" ? email.trim().toLowerCase() : "";

    const normalizedName =
        typeof name === "string" ? name.trim() : "";

    // Validate input
    if (!normalizedName || !normalizedEmail || !password) {
        return { status: 400, message: "All fields are required" };
    }

    if (normalizedName.length < 2) {
        return {
            status: 400,
            message: "Name must contain at least 2 characters",
        };
    }

    if (typeof password !== "string" || password.length < 6) {
        return {
            status: 400,
            message: "Password must be at least 6 characters",
        };
    }

    // Check existing account
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
        return { status: 409, message: "User already exists" };
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");

    const verificationTokenHash = crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex");

    const verificationExpiresAt = new Date(Date.now() + 30 * 60 * 1000);

    // Create unverified account
    const user = await User.create({
        name: normalizedName,
        email: normalizedEmail,
        password: hashedPassword,
        emailVerified: false,
        emailVerificationTokenHash: verificationTokenHash,
        emailVerificationExpiresAt: verificationExpiresAt,
    });

    // Build verification link
    const frontendUrl =
        process.env.FRONTEND_URL || "http://localhost:5173";

    const verificationUrl =
        `${frontendUrl}/verify-email?token=${verificationToken}` +
        `&email=${encodeURIComponent(normalizedEmail)}`;

    // Send or log verification link
    if (process.env.NODE_ENV === "development") {
        console.log("\n--- LOCAL EMAIL VERIFICATION LINK ---");
        console.log(verificationUrl);
        console.log("-------------------------------------\n");
    } else {
        try {
            await sendVerificationEmail({
                to: normalizedEmail,
                name: normalizedName,
                verificationUrl,
            });
        } catch (emailError) {
            await user.deleteOne();
            throw emailError;
        }
    }

    return {
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            emailVerified: user.emailVerified,
        },
    };
};

const verifyEmailUser = async ({ token, email }) => {
    const normalizedEmail =
        typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!token || !normalizedEmail) {
        return {
            status: 400,
            message: "Verification token and email are required.",
        };
    }

    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    const user = await User.findOne({
        email: normalizedEmail,
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpiresAt: { $gt: new Date() },
    });

    if (!user) {
        return {
            status: 400,
            message: "Verification link is invalid or expired.",
        };
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpiresAt = undefined;

    await user.save();

    return { success: true };
};
const resendVerificationEmailUser = async (rawEmail) => {
    const email =
        typeof rawEmail === "string"
            ? rawEmail.trim().toLowerCase()
            : "";

    if (!email) {
        return {
            status: 400,
            message: "Email is required.",
        };
    }

    const genericResponse = {
        success: true,
        message:
            "If the account needs verification, a verification link will be provided.",
    };

    const user = await User.findOne({ email });

    // Avoid revealing whether an account exists or is already verified.
    if (!user || user.emailVerified === true) {
        return genericResponse;
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");

    const verificationTokenHash = crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex");

    user.emailVerificationTokenHash = verificationTokenHash;
    user.emailVerificationExpiresAt = new Date(
        Date.now() + 30 * 60 * 1000
    );

    await user.save();

    const frontendUrl =
        process.env.FRONTEND_URL || "http://localhost:5173";

    const verificationUrl =
        `${frontendUrl}/verify-email?token=${verificationToken}` +
        `&email=${encodeURIComponent(email)}`;

    if (process.env.NODE_ENV === "development") {
        console.log("\n--- LOCAL EMAIL VERIFICATION LINK ---");
        console.log(verificationUrl);
        console.log("-------------------------------------\n");
    } else {
        await sendVerificationEmail({
            to: email,
            name: user.name,
            verificationUrl,
        });
    }

    return genericResponse;
};
const loginUser = async ({ email, password }) => {
    const normalizedEmail =
        typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!normalizedEmail || !password) {
        return {
            status: 400,
            message: "Email and Password are required",
        };
    }

    if (typeof password !== "string") {
        return {
            status: 400,
            message: "Invalid input",
        };
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
        return {
            status: 401,
            message: "Invalid Credentials",
        };
    }

    const isPasswordMatch = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordMatch) {
        return {
            status: 401,
            message: "Invalid Credentials",
        };
    }

    if (user.emailVerified !== true) {
        return {
            status: 403,
            message: "Please verify your email before logging in.",
        };
    }

    const token = generateToken(user._id);

    return { token };
};
const getCurrentUserProfile = async (userId) => {
    return await User.findById(userId).select(
        "name email emailVerified phoneNumber phoneVerified"
    );
};

module.exports = {
    registerUser,
    verifyEmailUser,
    resendVerificationEmailUser,
    loginUser,
    getCurrentUserProfile,
};
