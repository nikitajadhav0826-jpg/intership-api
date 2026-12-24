'use strict';
// Small, readable security middleware. You may use helmet and express-rate-limit instead,
// as long as the tests still pass and you can explain each header.

/**
 * Fixed-window rate limit per client IP.
 * options: { windowMs, max, now = Date.now }
 * Over the limit: 429 with a Retry-After header (seconds) and the error envelope, code RATE_LIMITED.
 */
function rateLimit({ windowMs, max, now = Date.now }) {
  const hits = new Map(); // ip -> { count, resetAt }
  return function limiter(req, res, next) {
    // TODO: find or start the window for req.ip; count this request; if count > max, answer 429.
    // TODO: delete old entries now and then so the Map does not grow forever.
    next();
  };
}

/** Security headers for every response. */
function securityHeaders() {
  return function headers(req, res, next) {
    // TODO: Content-Security-Policy: default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
    // TODO: X-Content-Type-Options: nosniff
    // TODO: Referrer-Policy: no-referrer   (or strict-origin-when-cross-origin)
    // TODO: X-Frame-Options: DENY          (older browsers; CSP frame-ancestors covers new ones)
    // TODO: Permissions-Policy: camera=(), microphone=(), geolocation=()
    next();
  };
}

module.exports = { rateLimit, securityHeaders };
