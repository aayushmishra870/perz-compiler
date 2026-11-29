// Import Mongoose for database schema and Node's crypto for generating unique share IDs
const mongoose = require("mongoose");
const crypto = require("crypto");

/**
 * Project Schema
 * Represents a coding project created by a user.
 * Stores metadata, visibility ('public' or 'private'), and a unique shareId for sharing URLs.
 */
const projectSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // References the User who owns this project
      required: true,
    },
    title: {
      type: String,
      required: [true, "Project title is required"],
      trim: true,
      default: "Untitled Project",
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    language: {
      type: String,
      required: [true, "Primary language is required"],
      trim: true,
      default: "javascript",
    },
    visibility: {
      type: String,
      enum: ["public", "private"], // Only 'public' or 'private' is allowed
      default: "private",
    },
    shareId: {
      type: String,
      unique: true,
      // Generates a short 8-character hex ID for clean public share links
      default: () => crypto.randomBytes(4).toString("hex"),
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Project", projectSchema);
