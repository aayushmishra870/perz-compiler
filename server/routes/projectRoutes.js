// Import Express Router, middleware, and controllers
const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");

const {
  createProject,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
  exploreProjects,
  getSharedProject,
} = require("../controllers/projectController");

const {
  getProjectFiles,
  createFile,
  updateFile,
  deleteFile,
} = require("../controllers/fileController");

const {
  toggleLike,
  toggleBookmark,
  getBookmarkedProjects,
  getComments,
  addComment,
  deleteComment,
} = require("../controllers/communityController");

// =========================================================================
// Public Discovery & Sharing Routes (placed before "/:id" route)
// =========================================================================

// List public projects with optional ?search=title and ?language=... filters
router.get("/explore", exploreProjects);

// List projects bookmarked by the logged-in user
router.get("/bookmarks", protect, getBookmarkedProjects);

// Read-only view of a shared project via shareId (returns 403 if private)
router.get("/share/:shareId", getSharedProject);

// =========================================================================
// Project CRUD Routes (Private — requires JWT)
// =========================================================================

router
  .route("/")
  .get(protect, getMyProjects)
  .post(protect, createProject);

router
  .route("/:id")
  .get(protect, getProjectById)
  .put(protect, updateProject)
  .delete(protect, deleteProject);

// =========================================================================
// File Management Routes inside a Project
// =========================================================================

router
  .route("/:projectId/files")
  .get(protect, getProjectFiles)
  .post(protect, createFile);

router
  .route("/:projectId/files/:fileId")
  .put(protect, updateFile)
  .delete(protect, deleteFile);

// =========================================================================
// Community Routes (Likes, Bookmarks, Comments on Public Projects)
// =========================================================================

router.post("/:projectId/like", protect, toggleLike);
router.post("/:projectId/bookmark", protect, toggleBookmark);

router
  .route("/:projectId/comments")
  .get(getComments)
  .post(protect, addComment);

router.delete("/:projectId/comments/:commentId", protect, deleteComment);

module.exports = router;
