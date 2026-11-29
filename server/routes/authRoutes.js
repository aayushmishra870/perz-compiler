// Import Express Router, auth controller functions, and JWT protection middleware
const express = require("express");
const router = express.Router();
const {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

// Public routes: registration and login
router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected profile routes: require a valid JWT token in the Authorization header
router
  .route("/profile")
  .get(protect, getProfile)
  .put(protect, updateProfile);

// Alias route kept for quick current-user lookup
router.get("/me", protect, getProfile);

module.exports = router;
