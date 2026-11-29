// Import Mongoose and Node's built-in crypto module to generate unique share IDs
const mongoose = require("mongoose");
const crypto = require("crypto");

/**
 * Snippet Schema
 * Stores each saved code snippet, its language, optional input, owner reference, and sharing ID.
 */
const snippetSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Snippet title is required"],
      trim: true,
      default: "Untitled Snippet",
    },
    language: {
      type: String,
      required: [true, "Programming language is required"],
      enum: ["javascript", "python", "cpp", "c", "java"], // Supported languages in Perz
      default: "javascript",
    },
    code: {
      type: String,
      required: [true, "Code content cannot be empty"],
    },
    stdin: {
      type: String,
      default: "", // Optional standard input for running programs
    },
    shareId: {
      type: String,
      unique: true,
      // Generates a short random 8-character hex string for clean sharing URLs
      default: () => crypto.randomBytes(4).toString("hex"),
    },
    isPublic: {
      type: Boolean,
      default: true, // Controls whether anyone with the share link can view this snippet
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // Links this snippet to the User who created it
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Snippet", snippetSchema);
