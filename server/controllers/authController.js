// Import jsonwebtoken to sign login tokens and User model for MongoDB queries
const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Helper: generateToken
 * Creates a JSON Web Token (JWT) signed with our server's JWT_SECRET.
 * The token stores the user's MongoDB _id inside its payload and expires in 7 days.
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

/**
 * Helper: formatUserResponse
 * Returns safe user fields (excluding the hashed password) for API responses.
 */
const formatUserResponse = (user, includeToken = false) => {
  const payload = {
    _id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    bio: user.bio,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  if (includeToken) {
    payload.token = generateToken(user._id);
  }

  return payload;
};

/**
 * @desc    Register a new user account
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerUser = async (req, res) => {
  try {
    const { name, username, email, password, bio } = req.body;

    // Step 1: Validate required registration inputs
    if (!name || !username || !email || !password) {
      return res.status(400).json({
        message: "Please provide name, username, email, and password",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters long",
      });
    }

    // Step 2: Check if email or username is already taken
    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    const existingUsername = await User.findOne({
      username: username.toLowerCase(),
    });
    if (existingUsername) {
      return res.status(400).json({ message: "Username is already taken" });
    }

    // Step 3: Create and save the user (bcryptjs hashes the password in User model's pre-save hook)
    const user = await User.create({
      name,
      username,
      email,
      password,
      bio: bio || "",
    });

    // Step 4: Return the created user profile along with a signed JWT token
    return res.status(201).json(formatUserResponse(user, true));
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Server error during registration",
    });
  }
};

/**
 * @desc    Authenticate user and return JWT token + user info
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate login inputs
    if (!email || !password) {
      return res.status(400).json({ message: "Please provide email and password" });
    }

    // Look up the user by email
    const user = await User.findOne({ email: email.toLowerCase() });

    // Verify user exists and entered password matches the bcrypt hash in MongoDB
    if (user && (await user.matchPassword(password))) {
      return res.json(formatUserResponse(user, true));
    }

    return res.status(401).json({ message: "Invalid email or password" });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Server error during login",
    });
  }
};

/**
 * @desc    View the logged-in user's profile
 * @route   GET /api/auth/profile
 * @access  Private (requires valid JWT)
 */
const getProfile = async (req, res) => {
  // req.user is attached by the protect middleware after verifying the JWT
  return res.json(formatUserResponse(req.user));
};

/**
 * @desc    Update the logged-in user's profile (name, username, bio, or password)
 * @route   PUT /api/auth/profile
 * @access  Private (requires valid JWT)
 */
const updateProfile = async (req, res) => {
  try {
    // Fetch the full user document from MongoDB so we can update and save it
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { name, username, bio, password } = req.body;

    // If changing username, check that the new username isn't used by someone else
    if (username && username.toLowerCase() !== user.username) {
      const usernameExists = await User.findOne({
        username: username.toLowerCase(),
      });
      if (usernameExists) {
        return res.status(400).json({ message: "Username is already taken" });
      }
      user.username = username;
    }

    if (name !== undefined) user.name = name;
    if (bio !== undefined) user.bio = bio;

    // If a new password is provided, validate length; pre-save hook will hash it automatically
    if (password) {
      if (password.length < 6) {
        return res.status(400).json({
          message: "Password must be at least 6 characters long",
        });
      }
      user.password = password;
    }

    const updatedUser = await user.save();
    return res.json(formatUserResponse(updatedUser));
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Server error while updating profile",
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
};
