const normalizePhoneNumber = (value) => {
    if (typeof value !== "string") return "";

    const digits = value.replace(/\D/g, "");

    const nationalNumber =
        digits.startsWith("91") && digits.length === 12
            ? digits.slice(2)
            : digits;

    if (!/^[6-9]\d{9}$/.test(nationalNumber)) {
        return "";
    }

    return `+91${nationalNumber}`;
};

module.exports = {
    normalizePhoneNumber,
};