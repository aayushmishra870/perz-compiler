// Import Mongoose to define the Bookmark schema
const mongoose = require("mongoose");

/**
 * Bookmark Schema
 * Tracks public projects saved/bookmarked by a user for later reference.
 */
const bookmarkSchema = new mongoose.Schema(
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

// Compound unique index prevents a user from bookmarking the same project twice
bookmarkSchema.index({ userId: 1, projectId: 1 }, { unique: true });

module.exports = mongoose.model("Bookmark", bookmarkSchema);
