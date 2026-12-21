const crypto = require("node:crypto");

const COOKIE_NAME = "date_admin";
const SESSION_SECONDS = 8 * 60 * 60;

function getAdminConfig() {
  const password = process.env.ADMIN_PASSWORD;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  if (!password || password.length < 16 || !sessionSecret || sessionSecret.length < 32) {
    return null;
  }

  return { password, sessionSecret };
}

function passwordMatches(input, configuredPassword) {
  const inputHash = crypto.createHash("sha256").update(input).digest();
  const configuredHash = crypto.createHash("sha256").update(configuredPassword).digest();
  return crypto.timingSafeEqual(inputHash, configuredHash);
}

function clientHash(req, sessionSecret) {
  const forwardedIp = req.headers["x-real-ip"]
    || req.headers["x-forwarded-for"]
    || "unknown";
  const clientIp = String(forwardedIp).split(",")[0].trim();

  return crypto.createHmac("sha256", sessionSecret).update(clientIp).digest("hex");
}

function signExpiry(expiry, sessionSecret) {
  return crypto
    .createHmac("sha256", sessionSecret)
    .update(String(expiry))
    .digest("base64url");
}

function setSessionCookie(res, sessionSecret) {
  const expiry = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const signature = signExpiry(expiry, sessionSecret);
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${expiry}.${signature}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=${SESSION_SECONDS}`
  );
}

function clearSessionCookie(res) {
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=0`
  );
}

function isAuthenticated(req) {
  const config = getAdminConfig();
  if (!config) return false;

  const cookieHeader = req.headers.cookie || "";
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  if (!cookie) return false;

  const token = cookie.slice(COOKIE_NAME.length + 1);
  const match = /^(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return false;

  const expiry = Number(match[1]);
  if (!Number.isSafeInteger(expiry) || expiry <= Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expected = Buffer.from(signExpiry(expiry, config.sessionSecret));
  const actual = Buffer.from(match[2]);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

module.exports = {
  clientHash,
  clearSessionCookie,
  getAdminConfig,
  isAuthenticated,
  passwordMatches,
  setSessionCookie
};
