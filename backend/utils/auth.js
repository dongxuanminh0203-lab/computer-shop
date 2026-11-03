const {
    createHmac,
    randomBytes,
    scrypt: scryptCallback,
    timingSafeEqual
} = require("node:crypto");
const { promisify } = require("node:util");

const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = "cptstore_session";
const SESSION_SECRET = process.env.SESSION_SECRET || randomBytes(32).toString("hex");

if (!process.env.SESSION_SECRET && process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET phải được cấu hình trong môi trường production");
}

if (!process.env.SESSION_SECRET) {
    console.warn("SESSION_SECRET chưa được cấu hình; phiên đăng nhập sẽ mất hiệu lực khi backend khởi động lại.");
}

const encode = (value) => Buffer.from(value).toString("base64url");

const sign = (value) =>
    createHmac("sha256", SESSION_SECRET).update(value).digest("base64url");

const hashPassword = async (password) => {
    const salt = randomBytes(16).toString("hex");
    const hash = await scrypt(password, salt, 64);

    return `scrypt$${salt}$${hash.toString("hex")}`;
};

const verifyPassword = async (password, storedHash) => {
    const [algorithm, salt, hashHex] = String(storedHash || "").split("$");

    if (algorithm !== "scrypt" || !salt || hashHex.length !== 128 ||
        !/^[a-f0-9]+$/i.test(hashHex)) {
        return false;
    }

    const expectedHash = Buffer.from(hashHex, "hex");
    const actualHash = await scrypt(password, salt, expectedHash.length);

    return expectedHash.length === actualHash.length &&
        timingSafeEqual(expectedHash, actualHash);
};

const createSessionToken = (account, durationSeconds) => {
    const expiresAt = Math.floor(Date.now() / 1000) + durationSeconds;
    const payload = encode(JSON.stringify({
        id: account.MaTK,
        name: account.HoTen,
        role: account.VaiTro,
        exp: expiresAt
    }));
    const signature = sign(payload);

    return { token: `${payload}.${signature}`, expiresAt };
};

const verifySessionToken = (token) => {
    if (!token || typeof token !== "string") {
        return null;
    }

    const [payload, signature, extra] = token.split(".");
    if (!payload || !signature || extra) {
        return null;
    }

    const expectedSignature = Buffer.from(sign(payload));
    const actualSignature = Buffer.from(signature);
    if (expectedSignature.length !== actualSignature.length ||
        !timingSafeEqual(expectedSignature, actualSignature)) {
        return null;
    }

    try {
        const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (!session.id || !session.role || !Number.isInteger(session.exp) ||
            session.exp <= Math.floor(Date.now() / 1000)) {
            return null;
        }

        return session;
    } catch {
        return null;
    }
};

const readCookie = (request, name) => {
    const cookieHeader = request.headers.cookie || "";
    const cookie = cookieHeader.split(";").map((part) => part.trim())
        .find((part) => part.startsWith(`${name}=`));

    return cookie ? cookie.slice(name.length + 1) : null;
};

const sessionCookieOptions = (maxAge) => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge
});

module.exports = {
    SESSION_COOKIE,
    createSessionToken,
    hashPassword,
    readCookie,
    sessionCookieOptions,
    verifyPassword,
    verifySessionToken
};
