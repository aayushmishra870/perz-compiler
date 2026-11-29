// Import Mongoose to define the Like schema
const mongoose = require("mongoose");

/**
 * Like Schema
 * Tracks when a user likes a public project.
 */
const likeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index ensures a user can only like a specific project once
likeSchema.index({ userId: 1, projectId: 1 }, { unique: true });

module.exports = mongoose.model("Like", likeSchema);
