const express = require("express");
const crypto = require("crypto");
const { createRateLimiter } = require("./rateLimit");

const router = express.Router();

const SESSION_COOKIE_NAME = "mira_admin_session";
// Maximum browser-accepted persistent cookie lifetime (400 days), refreshed on every /verify check
// so the session stays signed in indefinitely until explicit logout.
const SESSION_COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString("hex");

// Track explicitly logged-out token IDs (bounded FIFO set so memory stays flat).
const MAX_REVOKED_TOKENS = 1000;
const revokedTokens = new Set();

function revokeTokenId(jti) {
  if (!jti) return;
  revokedTokens.add(jti);
  while (revokedTokens.size > MAX_REVOKED_TOKENS) {
    const oldest = revokedTokens.values().next().value;
    if (oldest === undefined) break;
    revokedTokens.delete(oldest);
  }
}

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Trop de tentatives de connexion. Veuillez patienter 15 minutes.",
});

function safeEqualStrings(a, b) {
  const hashA = crypto.createHash("sha256").update(String(a)).digest();
  const hashB = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyScryptHash(plainPassword, storedHash) {
  const parts = String(storedHash).split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const salt = parts[1];
  const expectedHex = parts[2];
  if (!salt || !expectedHex) {
    return false;
  }
  try {
    const expected = Buffer.from(expectedHex, "hex");
    const derived = crypto.scryptSync(String(plainPassword), salt, expected.length);
    if (derived.length !== expected.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function getAdminConfig() {
  const envName = typeof process.env.ADMIN_USERNAME === "string" ? process.env.ADMIN_USERNAME.trim() : "";
  const envPasswordHash =
    typeof process.env.ADMIN_PASSWORD_HASH === "string" ? process.env.ADMIN_PASSWORD_HASH.trim() : "";
  const envPassword = typeof process.env.ADMIN_PASSWORD === "string" ? process.env.ADMIN_PASSWORD.trim() : "";

  if (!envName || (!envPasswordHash && !envPassword)) {
    return null;
  }

  return {
    name: envName,
    passwordHash: envPasswordHash || null,
    password: envPassword || null,
  };
}

function signSessionToken(adminName) {
  const payload = {
    sub: String(adminName),
    jti: crypto.randomBytes(16).toString("hex"),
    iat: Date.now(),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encodedPayload)
    .digest("base64url");
  return {
    token: `${encodedPayload}.${signature}`,
  };
}

function verifySessionToken(token) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encodedPayload)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    if (!payload || typeof payload.sub !== "string" || typeof payload.jti !== "string") {
      return null;
    }
    if (revokedTokens.has(payload.jti)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie;
  const cookies = {};
  if (typeof header !== "string" || !header.trim()) return cookies;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

function setSessionCookie(res, token) {
  res.append(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${SESSION_COOKIE_MAX_AGE_SECONDS}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function clearSessionCookie(res) {
  res.append(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function buildExplicitAllowedOrigins() {
  const origins = new Set();
  const rawList = [process.env.APP_URL, process.env.ALLOWED_ORIGINS].filter(Boolean).join(",");
  for (const entry of rawList.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    try {
      origins.add(new URL(trimmed).origin);
    } catch {
      // Ignore malformed origins
    }
  }
  return origins;
}

const CSRF_ALLOWED_ORIGINS = buildExplicitAllowedOrigins();

function isSafeCookieMutation(req) {
  const method = String(req.method || "").toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const requestedWith = String(req.get("x-requested-with") || "").trim().toLowerCase();
  if (requestedWith === "xmlhttprequest") {
    return true;
  }

  const originHeader = req.get("origin") || "";
  if (!originHeader) {
    return false;
  }

  if (CSRF_ALLOWED_ORIGINS.has(originHeader)) {
    return true;
  }

  const hostHeader = (req.get("x-forwarded-host") || req.get("host") || "").split(",")[0].trim();
  try {
    const parsed = new URL(originHeader);
    if (hostHeader && parsed.host === hostHeader) {
      return true;
    }
    if (
      process.env.NODE_ENV !== "production" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization || "";
  if (typeof authHeader !== "string" || !authHeader.trim()) return "";
  if (/^Bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^Bearer\s+/i, "").trim();
  }
  return authHeader.trim();
}

function extractSessionToken(req) {
  const bearer = extractBearerToken(req);
  if (bearer) {
    return { token: bearer, source: "bearer" };
  }
  const cookies = parseCookies(req);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { token: cookieToken, source: "cookie" };
  }
  return { token: "", source: null };
}

/* ============================================================
   AUTH MIDDLEWARE
============================================================ */

function requireAdminAuth(req, res, next) {
  try {
    const { token, source } = extractSessionToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentification administrateur requise.",
      });
    }

    const payload = verifySessionToken(token);
    if (!payload) {
      if (source === "cookie") {
        clearSessionCookie(res);
      }
      return res.status(401).json({
        success: false,
        message: "Session administrateur invalide ou expirée.",
      });
    }

    if (source === "cookie" && !isSafeCookieMutation(req)) {
      return res.status(403).json({
        success: false,
        message: "Requête refusée (vérification de sécurité).",
      });
    }

    req.admin = {
      name: payload.sub,
      jti: payload.jti,
      exp: payload.exp,
      authSource: source,
    };

    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Authentification invalide.",
    });
  }
}

/* ============================================================
   LOGIN
============================================================ */

router.post("/login", loginRateLimiter, (req, res) => {
  try {
    const config = getAdminConfig();
    if (!config) {
      return res.status(503).json({
        success: false,
        message:
          "Identifiants administrateur non configurés sur le serveur (ADMIN_USERNAME et ADMIN_PASSWORD).",
      });
    }

    const { name, password } = req.body || {};
    const inputName = typeof name === "string" ? name.trim().toLowerCase() : "";
    const configName = config.name.toLowerCase();
    const inputPassword = typeof password === "string" ? password.trim() : "";

    const nameMatches = Boolean(inputName) && safeEqualStrings(inputName, configName);
    let passwordMatches = false;

    if (config.passwordHash) {
      passwordMatches = verifyScryptHash(inputPassword, config.passwordHash);
    } else if (config.password) {
      passwordMatches = safeEqualStrings(inputPassword, config.password);
    }

    if (!nameMatches || !passwordMatches) {
      console.warn("⚠️ Failed admin login attempt.");
      return res.status(401).json({
        success: false,
        message: "Identifiant ou mot de passe incorrect.",
      });
    }

    loginRateLimiter.reset(req);
    const { token } = signSessionToken(config.name);
    setSessionCookie(res, token);

    return res.status(200).json({
      success: true,
      name: config.name,
      token,
      message: "Connexion réussie.",
    });
  } catch (error) {
    console.error("❌ Login error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur lors de la connexion.",
    });
  }
});

/* ============================================================
   LOGOUT (REVOKES CURRENT SESSION TOKEN & CLEARS COOKIE)
============================================================ */

router.post("/logout", (req, res) => {
  const { token, source } = extractSessionToken(req);
  if (source === "cookie" && !isSafeCookieMutation(req)) {
    return res.status(403).json({
      success: false,
      message: "Requête refusée (vérification de sécurité).",
    });
  }

  if (token) {
    const payload = verifySessionToken(token);
    if (payload?.jti) {
      revokeTokenId(payload.jti);
    }
  }

  clearSessionCookie(res);
  return res.status(200).json({
    success: true,
    message: "Déconnexion réussie.",
  });
});

/* ============================================================
   VERIFY CURRENT ADMIN SESSION (ROLLING REFRESH)
============================================================ */

router.get("/verify", requireAdminAuth, (req, res) => {
  const { token } = extractSessionToken(req);
  if (token) {
    setSessionCookie(res, token);
  }
  return res.status(200).json({
    success: true,
    name: req.admin.name,
  });
});

module.exports = router;
module.exports.requireAdminAuth = requireAdminAuth;