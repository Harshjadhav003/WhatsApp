const { generateToken } = require("../utils/token.utils");
const {
    authenticateFirebasePhone,
} = require("../services/firebase-auth.service");
const {
    requestPhoneOtp: requestPhoneOtpService,
    verifyPhoneOtp: verifyPhoneOtpService,
    requestPhoneLoginOtp: requestPhoneLoginOtpService,
    verifyPhoneLoginOtp: verifyPhoneLoginOtpService,
} = require("../services/phone-auth.service");
const {
    registerUser,
    verifyEmailUser,
    resendVerificationEmailUser,
    loginUser,
    getCurrentUserProfile,
} = require("../services/auth.service");

// Register Controller
const register = async (req, res) => {
    try {
        const result = await registerUser(req.body);

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        return res.status(201).json({
            success: true,
            message: "Account created. Check your email to verify it.",
            user: result.user,
        });
    } catch (error) {
        console.error("Register error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "User already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Could not complete registration. Please try again.",
        });
    }
};

const verifyEmail = async (req, res) => {
    try {
        const result = await verifyEmailUser({
            token: req.query.token,
            email: req.query.email,
        });

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Email verified successfully. You can now log in.",
        });
    } catch (error) {
        console.error("Email verification error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not verify email. Please try again.",
        });
    }
};


const resendVerificationEmail = async (req, res) => {
    try {
        const result = await resendVerificationEmailUser(req.body.email);

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        return res.status(200).json({
            success: true,
            message: result.message,
        });
    } catch (error) {
        console.error("Resend verification error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not process the request. Please try again.",
        });
    }
};


// Login Controller
const login = async (req, res) => {
    try {
        const result = await loginUser(req.body);

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Login Successful",
            token: result.token,
        });
    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};

// Firebase Phone Login Controller
const firebasePhoneLogin = async (req, res) => {
    try {
        const { idToken } = req.body;

        if (!idToken || typeof idToken !== "string") {
            return res.status(400).json({
                success: false,
                message: "Firebase ID token is required."
            });
        }

        // Verify Firebase ID token on the backend
const user = await authenticateFirebasePhone(idToken);

        // Generate the existing WhatsApp JWT
       const token = generateToken(user._id);

        return res.status(200).json({
            success: true,
            message: "Phone login successful.",
            token
        });

    } catch (error) {
        console.error("Firebase phone login error:", error.message);

        if (
            error.code === "auth/id-token-expired" ||
            error.code === "auth/argument-error" ||
            error.code === "auth/invalid-id-token"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired Firebase ID token."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Phone login failed. Please try again."
        });
    }
};

const requestPhoneOtp = async (req, res) => {
    try {
        if (process.env.NODE_ENV !== "development") {
            return res.status(503).json({
                success: false,
                message: "Development OTP is disabled outside development mode."
            });
        }

        const result = await requestPhoneOtpService(
            req.user.userId,
            req.body.phoneNumber
        );

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message
            });
        }

        console.log(
            `[DEV ONLY] Phone OTP for ${result.phoneNumber}: ${result.otp}`
        );

        return res.status(200).json({
            success: true,
            message: "Development OTP generated. Check the backend terminal."
        });
    } catch (error) {
        console.error("Request phone OTP error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This phone number is already in use."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Could not request OTP."
        });
    }
};
const verifyPhoneOtp = async (req, res) => {
    try {
        if (process.env.NODE_ENV !== "development") {
            return res.status(503).json({
                success: false,
                message: "Development OTP is disabled outside development mode."
            });
        }

        const result = await verifyPhoneOtpService(
            req.user.userId,
            req.body.otp
        );

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message
            });
        }

        return res.status(200).json({
            success: true,
            message: "Phone number verified successfully.",
            phoneNumber: result.phoneNumber,
            phoneVerified: result.phoneVerified
        });
    } catch (error) {
        console.error("Verify phone OTP error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This phone number is already in use."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Could not verify OTP."
        });
    }
};

const requestPhoneLoginOtp = async (req, res) => {
    try {
        if (process.env.NODE_ENV !== "development") {
            return res.status(503).json({
                success: false,
                message: "Phone login OTP is not available yet."
            });
        }

        const result = await requestPhoneLoginOtpService(
            req.body.phoneNumber
        );

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message
            });
        }

        if (result.otp) {
            console.log(
                `[DEV ONLY] Phone Login OTP for ${result.phoneNumber}: ${result.otp}`
            );
        }

        return res.status(200).json(result.genericResponse);
    } catch (error) {
        console.error("Request phone login OTP error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not request login OTP."
        });
    }
};

const verifyPhoneLoginOtp = async (req, res) => {
    try {
        if (process.env.NODE_ENV !== "development") {
            return res.status(503).json({
                success: false,
                message: "Phone login OTP is not available yet."
            });
        }

        const result = await verifyPhoneLoginOtpService(
            req.body.phoneNumber,
            req.body.otp
        );

        if (result.status) {
            return res.status(result.status).json({
                success: false,
                message: result.message
            });
        }

        return res.status(200).json({
            success: true,
            message: "Phone login successful.",
            token: result.token
        });
    } catch (error) {
        console.error("Verify phone login OTP error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not verify login OTP."
        });
    }
};

const getCurrentUser = async (req, res) => {
    try {
        const user = await getCurrentUserProfile(req.user.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User account not found.",
            });
        }

        return res.status(200).json({
            success: true,
            user,
        });
    } catch (error) {
        console.error("Get current user error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not fetch user profile.",
        });
    }
};
module.exports = {
    register,
    login,
    verifyEmail,
    resendVerificationEmail,
    requestPhoneOtp,
    verifyPhoneOtp,
    requestPhoneLoginOtp,
    verifyPhoneLoginOtp,
    getCurrentUser,
    firebasePhoneLogin
};