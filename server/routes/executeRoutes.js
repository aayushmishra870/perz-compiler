// Import Express Router, execution controllers, auth middleware, and rate limiter
const express = require("express");
const router = express.Router();
const { executeCode, getRuntimes } = require("../controllers/executeController");
const { protect } = require("../middleware/authMiddleware");
const { executeRateLimiter } = require("../middleware/rateLimiter");

// GET /api/execute/runtimes - Lists supported languages & versions from the Piston API
router.get("/runtimes", getRuntimes);

// POST /api/execute - Protected by JWT auth and rate limiter; runs user code in sandbox
router.post("/", protect, executeRateLimiter, executeCode);

module.exports = router;
