const admin = require("firebase-admin");

if (!admin.apps.length) {
    const credential = process.env.GOOGLE_APPLICATION_CREDENTIALS
        ? admin.credential.applicationDefault()
        : admin.credential.cert(
              require("../../serviceAccountKey.json")
          );

    admin.initializeApp({
        credential,
    });
}

module.exports = admin;
