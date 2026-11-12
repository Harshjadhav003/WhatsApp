const admin = require("../config/firebase");
const User = require("../models/user.model");
const { normalizePhoneNumber } = require("../utils/phone.utils");

const authenticateFirebasePhone = async (idToken) => {
    const decodedToken = await admin.auth().verifyIdToken(idToken);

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