const express = require("express");
const crypto = require("crypto");
const { createRateLimiter } = require("./rateLimit");

const router = express.Router();

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString("hex");

// Track explicitly logged-out token IDs until they naturally expire.
const revokedTokens = new Map();

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Trop de tentatives de connexion. Veuillez patienter 15 minutes.",
});

const cleanupRevoked = setInterval(() => {
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (now >= exp) {
      revokedTokens.delete(jti);
    }
  }
}, 15 * 60 * 1000);

if (typeof cleanupRevoked.unref === "function") {
  cleanupRevoked.unref();
}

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
  const now = Date.now();
  const payload = {
    sub: String(adminName),
    jti: crypto.randomBytes(16).toString("hex"),
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encodedPayload)
    .digest("base64url");
  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt: payload.exp,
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
    if (typeof payload.exp !== "number" || Date.now() >= payload.exp) {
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

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization || "";
  if (typeof authHeader !== "string" || !authHeader.trim()) return "";
  if (/^Bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^Bearer\s+/i, "").trim();
  }
  return authHeader.trim();
}

/* ============================================================
   AUTH MIDDLEWARE
============================================================ */

function requireAdminAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentification administrateur requise.",
      });
    }

    const payload = verifySessionToken(token);
    if (!payload) {
      return res.status(401).json({
        success: false,
        message: "Session administrateur invalide ou expirée.",
      });
    }

    req.admin = {
      name: payload.sub,
      jti: payload.jti,
      exp: payload.exp,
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
    const { token, expiresAt } = signSessionToken(config.name);

    return res.status(200).json({
      success: true,
      name: config.name,
      token,
      expiresAt,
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
   LOGOUT (REVOKES CURRENT SESSION TOKEN)
============================================================ */

router.post("/logout", requireAdminAuth, (req, res) => {
  if (req.admin?.jti && req.admin?.exp) {
    revokedTokens.set(req.admin.jti, req.admin.exp);
  }
  return res.status(200).json({
    success: true,
    message: "Déconnexion réussie.",
  });
});

/* ============================================================
   VERIFY CURRENT ADMIN SESSION
============================================================ */

router.get("/verify", requireAdminAuth, (req, res) => {
  return res.status(200).json({
    success: true,
    name: req.admin.name,
  });
});

module.exports = router;
module.exports.requireAdminAuth = requireAdminAuth;