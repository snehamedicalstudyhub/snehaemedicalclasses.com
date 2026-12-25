const crypto = require("crypto");

const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const ALLOWED_ISSUERS = new Set([
  "https://accounts.google.com",
  "accounts.google.com",
]);

let cachedKeys = null;
let cacheExpiresAt = 0;

function getGoogleClientId() {
  return String(process.env.GOOGLE_CLIENT_ID || "").trim();
}

function isGoogleAuthEnabled() {
  return Boolean(getGoogleClientId());
}

function decodeBase64Url(input) {
  const normalized = String(input || "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const pad = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + "=".repeat(pad), "base64");
}

function parseMaxAgeSeconds(cacheControl) {
  const match = String(cacheControl || "").match(/max-age=(\d+)/i);
  const seconds = match ? Number(match[1]) : 3600;
  if (!Number.isFinite(seconds) || seconds < 60) return 300;
  return Math.min(seconds, 21600);
}

async function fetchGooglePublicKeys(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedKeys && now < cacheExpiresAt) {
    return cachedKeys;
  }

  const res = await fetch(GOOGLE_JWKS_URL, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Google signing keys (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const keys = Array.isArray(data?.keys) ? data.keys : [];
  if (keys.length === 0) {
    throw new Error("Google signing key list was empty.");
  }

  const ttlMs = parseMaxAgeSeconds(res.headers.get("cache-control")) * 1000;
  cachedKeys = keys;
  cacheExpiresAt = now + ttlMs;
  return cachedKeys;
}

/**
 * Cryptographically verify a Google Identity Services ID token (JWT) against Google's JWKS keys.
 * Returns { sub, email, emailVerified, name, picture } or throws an Error with statusCode = 401.
 */
async function verifyGoogleIdToken(credential, options = {}) {
  const expectedClientId = options.clientId || getGoogleClientId();
  if (!expectedClientId) {
    const err = new Error("Google Sign-In is not configured on this server.");
    err.statusCode = 500;
    throw err;
  }

  if (typeof credential !== "string" || credential.trim().length < 50) {
    const err = new Error("Please sign in with your Google account first.");
    err.statusCode = 401;
    throw err;
  }

  const parts = credential.trim().split(".");
  if (parts.length !== 3) {
    const err = new Error("Invalid Google login token format.");
    err.statusCode = 401;
    throw err;
  }

  let header;
  let payload;
  try {
    header = JSON.parse(decodeBase64Url(parts[0]).toString("utf8"));
    payload = JSON.parse(decodeBase64Url(parts[1]).toString("utf8"));
  } catch {
    const err = new Error("Could not decode Google login token.");
    err.statusCode = 401;
    throw err;
  }

  if (header?.alg !== "RS256" || !header?.kid) {
    const err = new Error("Unsupported Google token algorithm.");
    err.statusCode = 401;
    throw err;
  }

  const keys = options.jwksKeys || (await fetchGooglePublicKeys(false));
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk && !options.jwksKeys) {
    const refreshed = await fetchGooglePublicKeys(true);
    jwk = refreshed.find((k) => k.kid === header.kid);
  }

  if (!jwk) {
    const err = new Error("Google signing key was not found. Please sign in again.");
    err.statusCode = 401;
    throw err;
  }

  const publicKey = crypto.createPublicKey({ key: jwk, format: "jwk" });
  const signingInput = Buffer.from(`${parts[0]}.${parts[1]}`, "utf8");
  const signature = decodeBase64Url(parts[2]);

  const signatureOk = crypto.verify("RSA-SHA256", signingInput, publicKey, signature);
  if (!signatureOk) {
    const err = new Error("Google login signature verification failed. Please sign in again.");
    err.statusCode = 401;
    throw err;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (!payload?.exp || Number(payload.exp) <= nowSeconds - 30) {
    const err = new Error("Your Google sign-in session expired. Please sign in with Google again.");
    err.statusCode = 401;
    throw err;
  }

  if (!ALLOWED_ISSUERS.has(String(payload.iss || ""))) {
    const err = new Error("Invalid Google token issuer.");
    err.statusCode = 401;
    throw err;
  }

  const audList = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audList.includes(expectedClientId)) {
    const err = new Error("Google token client mismatch.");
    err.statusCode = 401;
    throw err;
  }

  const email = String(payload.email || "").trim().toLowerCase();
  const sub = String(payload.sub || "").trim();
  const emailVerified =
    payload.email_verified === true || payload.email_verified === "true";

  if (!sub || !email || !emailVerified) {
    const err = new Error("Your Google account must have a verified email address.");
    err.statusCode = 401;
    throw err;
  }

  return {
    sub,
    email,
    emailVerified: true,
    name: String(payload.name || "").trim().slice(0, 120),
    picture: String(payload.picture || "").trim(),
  };
}

module.exports = {
  getGoogleClientId,
  isGoogleAuthEnabled,
  verifyGoogleIdToken,
};
