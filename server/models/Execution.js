// Import Mongoose to define the Execution history schema
const mongoose = require("mongoose");

/**
 * Execution Schema
 * Records every code execution request and its result in MongoDB.
 * Helps track user execution history, output, errors, and status.
 */
const executionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // The logged-in user who ran the code
      required: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project", // Optional link if the code was executed from a saved project
      default: null,
    },
    language: {
      type: String,
      required: [true, "Programming language is required"],
      trim: true,
    },
    sourceCode: {
      type: String,
      required: [true, "Source code is required"],
    },
    stdin: {
      type: String,
      default: "",
    },
    stdout: {
      type: String,
      default: "",
    },
    stderr: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      default: "Completed",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Execution", executionSchema);
