const crypto = require("crypto");
const User = require("../models/user.model");
const { normalizePhoneNumber } = require("../utils/phone.utils");
const { generateToken } = require("../utils/token.utils");

const generateOtp = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

const hashOtp = (otp) => {
    return crypto.createHash("sha256").update(otp).digest("hex");
};

const isValidOtpHash = (submittedHash, storedHash) => {
    const submittedBuffer = Buffer.from(submittedHash, "hex");
    const storedBuffer = Buffer.from(storedHash, "hex");

    return (
        submittedBuffer.length === storedBuffer.length &&
        crypto.timingSafeEqual(submittedBuffer, storedBuffer)
    );
};

const requestPhoneOtp = async (userId, rawPhoneNumber) => {
    const phoneNumber = normalizePhoneNumber(rawPhoneNumber);

    if (!phoneNumber) {
        return { status: 400, message: "Enter a valid Indian mobile number." };
    }

    const user = await User.findById(userId);

    if (!user) {
        return { status: 404, message: "User account not found." };
    }

    if (user.phoneVerified && user.phoneNumber === phoneNumber) {
        return { status: 409, message: "This phone number is already verified." };
    }

    const existingUser = await User.findOne({
        _id: { $ne: user._id },
        $or: [
            { phoneNumber },
            { pendingPhoneNumber: phoneNumber },
        ],
    });

    if (existingUser) {
        return {
            status: 409,
            message: "This phone number is already associated with another account.",
        };
    }

    const now = Date.now();

    if (
        user.phoneOtpLastSentAt &&
        now - user.phoneOtpLastSentAt.getTime() < 60 * 1000
    ) {
        return {
            status: 429,
            message: "Please wait 60 seconds before requesting another OTP.",
        };
    }

    const otp = generateOtp();

    user.pendingPhoneNumber = phoneNumber;
    user.phoneOtpHash = hashOtp(otp);
    user.phoneOtpExpiresAt = new Date(now + 5 * 60 * 1000);
    user.phoneOtpAttempts = 0;
    user.phoneOtpLastSentAt = new Date(now);

    await user.save();

    return { otp, phoneNumber };
};

const verifyPhoneOtp = async (userId, rawOtp) => {
    const otp = typeof rawOtp === "string" ? rawOtp.trim() : "";

    if (!/^\d{6}$/.test(otp)) {
        return { status: 400, message: "Enter a valid 6-digit OTP." };
    }

    const user = await User.findById(userId);

    if (!user || !user.pendingPhoneNumber) {
        return { status: 400, message: "No pending phone verification found." };
    }

    if (
        !user.phoneOtpHash ||
        !user.phoneOtpExpiresAt ||
        user.phoneOtpExpiresAt.getTime() <= Date.now() ||
        user.phoneOtpAttempts >= 5
    ) {
        user.phoneOtpHash = undefined;
        user.phoneOtpExpiresAt = undefined;
        user.phoneOtpAttempts = 0;
        await user.save();

        return {
            status: 400,
            message: "OTP is invalid, expired, or attempts are exhausted. Request a new OTP.",
        };
    }

    if (hashOtp(otp) !== user.phoneOtpHash) {
        user.phoneOtpAttempts += 1;

        if (user.phoneOtpAttempts >= 5) {
            user.phoneOtpHash = undefined;
            user.phoneOtpExpiresAt = undefined;
        }

        await user.save();

        return { status: 400, message: "Invalid OTP." };
    }

    user.phoneNumber = user.pendingPhoneNumber;
    user.pendingPhoneNumber = undefined;
    user.phoneVerified = true;
    user.phoneOtpHash = undefined;
    user.phoneOtpExpiresAt = undefined;
    user.phoneOtpAttempts = 0;
    user.phoneOtpLastSentAt = undefined;

    await user.save();

    return {
        phoneNumber: user.phoneNumber,
        phoneVerified: user.phoneVerified,
    };
};

const requestPhoneLoginOtp = async (rawPhoneNumber) => {
    const phoneNumber = normalizePhoneNumber(rawPhoneNumber);

    if (!phoneNumber) {
        return { status: 400, message: "Enter a valid Indian mobile number." };
    }

    const user = await User.findOne({
        phoneNumber,
        phoneVerified: true,
    });

    const genericResponse = {
        success: true,
        message: "If an eligible account exists, an OTP has been generated.",
    };

    if (!user) return { genericResponse };

    const now = Date.now();

    if (
        user.phoneLoginOtpLastSentAt &&
        now - user.phoneLoginOtpLastSentAt.getTime() < 60 * 1000
    ) {
        return { genericResponse };
    }

    const otp = generateOtp();

    user.phoneLoginOtpHash = hashOtp(otp);
    user.phoneLoginOtpExpiresAt = new Date(now + 5 * 60 * 1000);
    user.phoneLoginOtpAttempts = 0;
    user.phoneLoginOtpLastSentAt = new Date(now);

    await user.save();

    return { otp, phoneNumber, genericResponse };
};

const verifyPhoneLoginOtp = async (rawPhoneNumber, rawOtp) => {
    const phoneNumber = normalizePhoneNumber(rawPhoneNumber);
    const otp = typeof rawOtp === "string" ? rawOtp.trim() : "";

    if (!phoneNumber || !/^\d{6}$/.test(otp)) {
        return {
            status: 400,
            message: "Enter a valid phone number and 6-digit OTP.",
        };
    }

    const user = await User.findOne({
        phoneNumber,
        phoneVerified: true,
    });

    if (!user || !user.phoneLoginOtpHash) {
        return { status: 400, message: "Invalid or expired OTP." };
    }

    if (
        !user.phoneLoginOtpExpiresAt ||
        user.phoneLoginOtpExpiresAt.getTime() <= Date.now() ||
        user.phoneLoginOtpAttempts >= 5
    ) {
        user.phoneLoginOtpHash = undefined;
        user.phoneLoginOtpExpiresAt = undefined;
        user.phoneLoginOtpAttempts = 0;
        await user.save();

        return {
            status: 400,
            message: "OTP expired or attempts exhausted. Request a new OTP.",
        };
    }

    if (!isValidOtpHash(hashOtp(otp), user.phoneLoginOtpHash)) {
        user.phoneLoginOtpAttempts += 1;

        if (user.phoneLoginOtpAttempts >= 5) {
            user.phoneLoginOtpHash = undefined;
            user.phoneLoginOtpExpiresAt = undefined;
        }

        await user.save();

        return { status: 400, message: "Invalid or expired OTP." };
    }

    user.phoneLoginOtpHash = undefined;
    user.phoneLoginOtpExpiresAt = undefined;
    user.phoneLoginOtpAttempts = 0;

    await user.save();

    return {
        token: generateToken(user._id),
    };
};

module.exports = {
    requestPhoneOtp,
    verifyPhoneOtp,
    requestPhoneLoginOtp,
    verifyPhoneLoginOtp,
};