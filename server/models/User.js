// Import Mongoose for MongoDB schema creation and bcryptjs for password hashing
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

/**
 * User Schema
 * Defines the structure of a user document stored in the MongoDB "users" collection.
 * Fields: name, username, email, password (hashed), bio, plus createdAt/updatedAt timestamps.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please provide your full name"],
      trim: true,
    },
    username: {
      type: String,
      required: [true, "Please provide a username"],
      unique: true, // Ensures no two users can register the same username
      lowercase: true,
      trim: true,
      minlength: [3, "Username must be at least 3 characters long"],
    },
    email: {
      type: String,
      required: [true, "Please provide an email address"],
      unique: true, // Prevents duplicate accounts with the same email
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Please provide a password"],
      minlength: [6, "Password must be at least 6 characters long"],
    },
    bio: {
      type: String,
      default: "",
      trim: true,
      maxlength: [250, "Bio cannot exceed 250 characters"],
    },
  },
  {
    // Automatically adds 'createdAt' and 'updatedAt' date fields to every user document
    timestamps: true,
  }
);

/**
 * Password Hashing Hook (pre-save middleware)
 * Runs automatically right before a User document is saved to MongoDB.
 *
 * How password hashing works:
 * 1. A random "salt" (10 rounds) is generated so identical passwords produce different hashes.
 * 2. bcryptjs combines the salt with the plain-text password and creates a one-way hash.
 * 3. Only the irreversible hash is stored in MongoDB, keeping user passwords safe.
 */
userSchema.pre("save", async function () {
  // Only hash the password if it was newly created or changed
  if (!this.isModified("password")) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Password Verification Method (matchPassword)
 * Used during login to compare the plain-text password typed by the user
 * against the hashed password saved in MongoDB.
 * Returns true if they match, or false if they do not.
 */
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
