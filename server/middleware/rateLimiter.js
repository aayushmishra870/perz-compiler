// Import express-rate-limit to protect sensitive routes from spam, brute-force, or abuse
const rateLimit = require("express-rate-limit");

/**
 * Code Execution Rate Limiter
 * Limits each IP address to a maximum of 20 code execution requests per minute.
 * Prevents server overload and protects external sandbox API quotas.
 */
const executeRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  max: 20, // Maximum 20 requests per window per IP
  standardHeaders: true, // Return RateLimit-* headers in the response
  legacyHeaders: false,
  message: {
    message: "Too many code execution requests. Please wait a minute and try again.",
  },
});

/**
 * Auth Rate Limiter
 * Limits each IP address to 30 authentication requests per 15 minutes
 * to protect login/register endpoints against brute-force password guessing.
 */
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minute window
  max: 30, // Maximum 30 requests per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many authentication attempts. Please try again later.",
  },
});

module.exports = {
  executeRateLimiter,
  authRateLimiter,
};
