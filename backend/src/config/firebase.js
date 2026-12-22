
const { initializeApp, getApps, applicationDefault, cert } = require("firebase-admin/app");

if (getApps().length === 0) {
    const credential = process.env.GOOGLE_APPLICATION_CREDENTIALS
        ? applicationDefault()
        : cert(require("../../serviceAccountKey.json"));

    initializeApp({
        credential,
    });
}

module.exports = require("firebase-admin/app").getApp();
