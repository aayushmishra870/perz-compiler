// Import Project and community models (Like, Bookmark, Comment)
const Project = require("../models/Project");
const Like = require("../models/Like");
const Bookmark = require("../models/Bookmark");
const Comment = require("../models/Comment");

/**
 * Helper: findPublicProject
 * Ensures the target project exists and is marked as 'public' before allowing community actions.
 */
const findPublicProject = async (projectId, res) => {
  const project = await Project.findById(projectId);

  if (!project) {
    res.status(404).json({ message: "Project not found" });
    return null;
  }

  if (project.visibility !== "public") {
    res.status(403).json({
      message: "Community actions are only allowed on public projects.",
    });
    return null;
  }

  return project;
};

/**
 * @desc    Toggle like on a public project (like if not liked, unlike if already liked)
 * @route   POST /api/projects/:projectId/like
 * @access  Private
 */
const toggleLike = async (req, res) => {
  try {
    const project = await findPublicProject(req.params.projectId, res);
    if (!project) return;

    const existingLike = await Like.findOne({
      userId: req.user._id,
      projectId: project._id,
    });

    let liked;
    if (existingLike) {
      await existingLike.deleteOne();
      liked = false;
    } else {
      await Like.create({ userId: req.user._id, projectId: project._id });
      liked = true;
    }

    const likesCount = await Like.countDocuments({ projectId: project._id });
    return res.json({ liked, likesCount });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to toggle like",
    });
  }
};

/**
 * @desc    Toggle bookmark on a public project
 * @route   POST /api/projects/:projectId/bookmark
 * @access  Private
 */
const toggleBookmark = async (req, res) => {
  try {
    const project = await findPublicProject(req.params.projectId, res);
    if (!project) return;

    const existingBookmark = await Bookmark.findOne({
      userId: req.user._id,
      projectId: project._id,
    });

    let bookmarked;
    if (existingBookmark) {
      await existingBookmark.deleteOne();
      bookmarked = false;
    } else {
      await Bookmark.create({ userId: req.user._id, projectId: project._id });
      bookmarked = true;
    }

    return res.json({ bookmarked });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to toggle bookmark",
    });
  }
};

/**
 * @desc    Get all public projects bookmarked by the logged-in user
 * @route   GET /api/projects/bookmarks
 * @access  Private
 */
const getBookmarkedProjects = async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ userId: req.user._id })
      .populate({
        path: "projectId",
        populate: { path: "owner", select: "name username" },
      })
      .sort({ createdAt: -1 });

    // Filter out any deleted or now-private projects
    const projects = bookmarks
      .map((item) => item.projectId)
      .filter((project) => project && project.visibility === "public");

    return res.json(projects);
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to fetch bookmarked projects",
    });
  }
};

/**
 * @desc    Get all comments on a public project
 * @route   GET /api/projects/:projectId/comments
 * @access  Public
 */
const getComments = async (req, res) => {
  try {
    const project = await findPublicProject(req.params.projectId, res);
    if (!project) return;

    const comments = await Comment.find({ projectId: project._id })
      .populate("userId", "name username")
      .sort({ createdAt: -1 });

    return res.json(comments);
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to load comments",
    });
  }
};

/**
 * @desc    Post a new comment on a public project
 * @route   POST /api/projects/:projectId/comments
 * @access  Private
 */
const addComment = async (req, res) => {
  try {
    const project = await findPublicProject(req.params.projectId, res);
    if (!project) return;

    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Comment text cannot be empty" });
    }

    const comment = await Comment.create({
      userId: req.user._id,
      projectId: project._id,
      text: text.trim(),
    });

    // Populate user info before sending the new comment back to the client
    const populatedComment = await comment.populate("userId", "name username");
    return res.status(201).json(populatedComment);
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to post comment",
    });
  }
};

/**
 * @desc    Delete a comment (allowed for the comment author or project owner)
 * @route   DELETE /api/projects/:projectId/comments/:commentId
 * @access  Private
 */
const deleteComment = async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const comment = await Comment.findOne({
      _id: req.params.commentId,
      projectId: project._id,
    });

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const isCommentAuthor =
      comment.userId.toString() === req.user._id.toString();
    const isProjectOwner =
      project.owner.toString() === req.user._id.toString();

    if (!isCommentAuthor && !isProjectOwner) {
      return res.status(403).json({
        message: "Not authorized to delete this comment",
      });
    }

    await comment.deleteOne();
    return res.json({ message: "Comment deleted successfully" });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to delete comment",
    });
  }
};

module.exports = {
  toggleLike,
  toggleBookmark,
  getBookmarkedProjects,
  getComments,
  addComment,
  deleteComment,
};
