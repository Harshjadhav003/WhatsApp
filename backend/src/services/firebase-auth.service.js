const { getAuth } = require("firebase-admin/auth");
const app = require("../config/firebase");
const User = require("../models/user.model");
const { normalizePhoneNumber } = require("../utils/phone.utils");

const authenticateFirebasePhone = async (idToken) => {
    const decodedToken = await getAuth(app).verifyIdToken(idToken);

    const phoneNumber = normalizePhoneNumber(decodedToken.phone_number);

    if (!phoneNumber) {
        throw new Error("Invalid Firebase phone number");
    }

    const user = await User.findOne({
        phoneNumber,
        phoneVerified: true,
    });

    return user;
};

module.exports = {
    authenticateFirebasePhone,
};
