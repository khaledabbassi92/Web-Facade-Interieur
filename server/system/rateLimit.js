function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();

  // Periodically remove expired entries so memory stays bounded.
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) {
        hits.delete(key);
      }
    }
  }, Math.max(windowMs, 60 * 1000));

  if (typeof cleanupInterval.unref === "function") {
    cleanupInterval.unref();
  }

  function getClientKey(req) {
    return req.ip || req.socket?.remoteAddress || "unknown";
  }

  function middleware(req, res, next) {
    const key = getClientKey(req);
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message: message || "Trop de requêtes. Veuillez réessayer plus tard.",
      });
    }

    return next();
  }

  middleware.reset = (req) => {
    hits.delete(getClientKey(req));
  };

  return middleware;
}

module.exports = { createRateLimiter };
