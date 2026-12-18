
const nodemailer = require("nodemailer");

const getTransporter = () => {
    const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS } = process.env;

if (!EMAIL_HOST || !EMAIL_PORT || !EMAIL_USER || !EMAIL_PASS || !process.env.EMAIL_FROM) {
    throw new Error("Email SMTP configuration is incomplete.");
}

    return nodemailer.createTransport({
        host: EMAIL_HOST,
        port: Number(EMAIL_PORT),
        secure: Number(EMAIL_PORT) === 465,
        auth: {
            user: EMAIL_USER,
            pass: EMAIL_PASS,
        },
    });
};

const escapeHtml = (value) =>
    String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

async function sendVerificationEmail({ to, name, verificationUrl }) {
    const transporter = getTransporter();

    const safeName = escapeHtml(name);
    const safeUrl = escapeHtml(verificationUrl);

    const result = await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to,
        subject: "Verify your WhatsApp account",
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto;">
                <h2>Welcome to WhatsApp!</h2>
                <p>Hi ${safeName},</p>
                <p>Please verify your email address by clicking below.</p>
                <a
                    href="${safeUrl}"
                    style="display:inline-block;padding:12px 20px;background:#16a34a;color:#fff;text-decoration:none;border-radius:6px;"
                >
                    Verify Email
                </a>
                <p>If you did not create this account, you can ignore this email.</p>
            </div>
        `,
    });

    return result;
}

module.exports = { sendVerificationEmail };
