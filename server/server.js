// Load environment variables from .env file at the very start
require("dotenv").config();

// Import required packages and local modules
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

// Import route files and rate limiters
const authRoutes = require("./routes/authRoutes");
const projectRoutes = require("./routes/projectRoutes");
const snippetRoutes = require("./routes/snippetRoutes");
const executeRoutes = require("./routes/executeRoutes");
const { authRateLimiter } = require("./middleware/rateLimiter");

// Initialize the Express application
const app = express();

// Connect to MongoDB
connectDB();

/**
 * CORS (Cross-Origin Resource Sharing) Middleware
 * Allows the React frontend (running on a different port during dev) to send requests to this API.
 * In production, replace the origin with your deployed frontend URL.
 */
app.use(
  cors({
    origin: [
      "http://localhost:5173", // Vite dev server
      "http://localhost:4173", // Vite preview server
      process.env.CLIENT_ORIGIN || "", // Optional: deployed frontend URL from .env
    ].filter(Boolean),
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// Middleware: Parse incoming JSON bodies with a 200 kb size limit.
// Limiting payload size prevents memory exhaustion / DoS attacks from oversized requests.
app.use(express.json({ limit: "200kb" }));

// Health check route — quickly confirms the server is running
app.get("/", (req, res) => {
  res.json({ message: "Welcome to Perz Code Editor API 🚀" });
});

// Mount API route handlers
// authRateLimiter on /api/auth limits brute-force login/register attempts (30 req / 15 min)
app.use("/api/auth", authRateLimiter, authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/snippets", snippetRoutes);
app.use("/api/execute", executeRoutes);

// Global 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found` });
});

// Global error handler — catches any unhandled errors passed via next(err)
app.use((err, req, res, _next) => {
  console.error("Unhandled error:", err.message);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

// Start listening on the configured port (defaults to 5000)
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
