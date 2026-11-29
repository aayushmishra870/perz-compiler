// Import Mongoose to define the File schema
const mongoose = require("mongoose");

/**
 * File Schema
 * Represents an individual source code file inside a Project.
 * Linked to its parent project via projectId.
 */
const fileSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project", // References the parent Project
      required: true,
    },
    filename: {
      type: String,
      required: [true, "Filename is required"],
      trim: true,
    },
    content: {
      type: String,
      default: "",
    },
    language: {
      type: String,
      required: [true, "File language is required"],
      trim: true,
      default: "javascript",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate filenames within the same project
fileSchema.index({ projectId: 1, filename: 1 }, { unique: true });

module.exports = mongoose.model("File", fileSchema);
