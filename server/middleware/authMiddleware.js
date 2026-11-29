// Import jsonwebtoken to verify JWT signatures and User model to look up the user
const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * JWT Authentication Middleware (protect)
 * Protects private routes so only logged-in users with a valid token can access them.
 *
 * How JWT verification works:
 * 1. Client sends the token in the HTTP header: "Authorization: Bearer <token>".
 * 2. We extract the token and verify its signature using process.env.JWT_SECRET.
 * 3. If valid, jwt.verify() returns the decoded payload containing the user's ID.
 * 4. We fetch that user from MongoDB (excluding the password) and attach it to req.user.
 */
const protect = async (req, res, next) => {
  let token;

  // Check if the Authorization header exists and follows the "Bearer <token>" format
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      // Split "Bearer <token>" and grab the actual token string
      token = req.headers.authorization.split(" ")[1];

      // Verify the token's signature and expiration using the server's secret key
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Load the user from MongoDB using the decoded ID, omitting the hashed password
      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user) {
        return res.status(401).json({ message: "Not authorized, user not found" });
      }

      // Verification succeeded — pass control to the next middleware or route handler
      return next();
    } catch (error) {
      return res.status(401).json({ message: "Not authorized, invalid or expired token" });
    }
  }

  // Reject request if no Authorization Bearer token was provided
  return res.status(401).json({ message: "Not authorized, no token provided" });
};

module.exports = { protect };
