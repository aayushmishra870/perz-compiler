// Import Express Router, snippet controllers, and auth middleware
const express = require("express");
const router = express.Router();
const {
  createSnippet,
  getUserSnippets,
  getSnippetById,
  updateSnippet,
  deleteSnippet,
  getSharedSnippet,
} = require("../controllers/snippetController");
const { protect } = require("../middleware/authMiddleware");

// Public route: anyone with a shareId link can view a public snippet
// Note: Defined before "/:id" so Express doesn't treat "share" as an :id parameter
router.get("/share/:shareId", getSharedSnippet);

// Protected routes: user must be logged in to create, list, edit, or delete snippets
router.route("/")
  .get(protect, getUserSnippets)
  .post(protect, createSnippet);

router.route("/:id")
  .get(protect, getSnippetById)
  .put(protect, updateSnippet)
  .delete(protect, deleteSnippet);

module.exports = router;
