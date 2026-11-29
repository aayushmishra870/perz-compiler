// Import models used for project CRUD, file cleanup, and community counts
const Project = require("../models/Project");
const File = require("../models/File");
const Like = require("../models/Like");
const Bookmark = require("../models/Bookmark");
const Comment = require("../models/Comment");

/**
 * Helper to escape special regex characters when searching user input safely.
 */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * @desc    Create a new coding project (and optional starter files)
 * @route   POST /api/projects
 * @access  Private
 */
const createProject = async (req, res) => {
  try {
    const { title, description, language, visibility, files } = req.body;

    // Create the project owned by the currently logged-in user
    const project = await Project.create({
      owner: req.user._id,
      title: title || "Untitled Project",
      description: description || "",
      language: language || "javascript",
      visibility: visibility === "public" ? "public" : "private",
    });

    // If starter files were provided in the request, save them under this project
    let createdFiles = [];
    if (Array.isArray(files) && files.length > 0) {
      const filesToInsert = files.map((file) => ({
        projectId: project._id,
        filename: file.filename,
        content: file.content || "",
        language: file.language || project.language,
      }));
      createdFiles = await File.insertMany(filesToInsert);
    }

    return res.status(201).json({
      ...project.toObject(),
      files: createdFiles,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to create project",
    });
  }
};

/**
 * @desc    Get all projects owned by the logged-in user
 * @route   GET /api/projects
 * @access  Private
 */
const getMyProjects = async (req, res) => {
  try {
    const projects = await Project.find({ owner: req.user._id }).sort({
      updatedAt: -1,
    });

    return res.json(projects);
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to fetch your projects",
    });
  }
};

/**
 * @desc    Get a single project by ID along with its files
 * @route   GET /api/projects/:id
 * @access  Private (owner can view private projects; any logged-in user can view public)
 */
const getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).populate(
      "owner",
      "name username"
    );

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Block access to private projects if the requester is not the owner
    const isOwner = project.owner._id.toString() === req.user._id.toString();
    if (project.visibility === "private" && !isOwner) {
      return res.status(403).json({
        message: "Access denied. This project is private.",
      });
    }

    const files = await File.find({ projectId: project._id }).sort({
      filename: 1,
    });

    return res.json({
      ...project.toObject(),
      files,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to fetch project",
    });
  }
};

/**
 * @desc    Update a project's metadata (owner only)
 * @route   PUT /api/projects/:id
 * @access  Private
 */
const updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Ownership check: only the project creator can edit it
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Not authorized. Only the project owner can update this project.",
      });
    }

    const { title, description, language, visibility } = req.body;

    if (title !== undefined) project.title = title;
    if (description !== undefined) project.description = description;
    if (language !== undefined) project.language = language;
    if (visibility === "public" || visibility === "private") {
      project.visibility = visibility;
    }

    const updatedProject = await project.save();
    return res.json(updatedProject);
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to update project",
    });
  }
};

/**
 * @desc    Delete a project and all its files, likes, bookmarks, and comments (owner only)
 * @route   DELETE /api/projects/:id
 * @access  Private
 */
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Ownership check: only the project creator can delete it
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Not authorized. Only the project owner can delete this project.",
      });
    }

    // Clean up all related records so no orphaned data stays in MongoDB
    await Promise.all([
      File.deleteMany({ projectId: project._id }),
      Like.deleteMany({ projectId: project._id }),
      Bookmark.deleteMany({ projectId: project._id }),
      Comment.deleteMany({ projectId: project._id }),
      project.deleteOne(),
    ]);

    return res.json({ message: "Project and related data deleted successfully" });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to delete project",
    });
  }
};

/**
 * @desc    Explore all public projects with optional search by title or language filter
 * @route   GET /api/projects/explore?search=...&language=...
 * @access  Public
 */
const exploreProjects = async (req, res) => {
  try {
    const { search, language } = req.query;

    // Only return projects marked as public
    const query = { visibility: "public" };

    // Filter by title (case-insensitive partial match) if search term is provided
    if (search && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      query.title = { $regex: safeSearch, $options: "i" };
    }

    // Filter by language (exact case-insensitive match) if language is provided
    if (language && language.trim() && language !== "all") {
      const safeLang = escapeRegex(language.trim());
      query.language = { $regex: `^${safeLang}$`, $options: "i" };
    }

    const projects = await Project.find(query)
      .populate("owner", "name username")
      .sort({ updatedAt: -1 });

    // Attach like and comment counts to each public project for the Explore feed
    const enrichedProjects = await Promise.all(
      projects.map(async (project) => {
        const [likesCount, commentsCount] = await Promise.all([
          Like.countDocuments({ projectId: project._id }),
          Comment.countDocuments({ projectId: project._id }),
        ]);

        return {
          ...project.toObject(),
          likesCount,
          commentsCount,
        };
      })
    );

    return res.json(enrichedProjects);
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to load public projects",
    });
  }
};

/**
 * @desc    Read-only view of a shared project via its unique shareId
 * @route   GET /api/projects/share/:shareId
 * @access  Public (returns 403 Forbidden if the project is private)
 */
const getSharedProject = async (req, res) => {
  try {
    const project = await Project.findOne({ shareId: req.params.shareId }).populate(
      "owner",
      "name username bio"
    );

    if (!project) {
      return res.status(404).json({ message: "Shared project not found" });
    }

    // Explicitly block access with 403 if the owner made this project private
    if (project.visibility === "private") {
      return res.status(403).json({
        message: "This project is private and cannot be viewed via share link.",
      });
    }

    // Fetch files, like count, and comments for the read-only share page
    const [files, likesCount, comments] = await Promise.all([
      File.find({ projectId: project._id }).sort({ filename: 1 }),
      Like.countDocuments({ projectId: project._id }),
      Comment.find({ projectId: project._id })
        .populate("userId", "name username")
        .sort({ createdAt: -1 }),
    ]);

    return res.json({
      ...project.toObject(),
      files,
      likesCount,
      comments,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to load shared project",
    });
  }
};

module.exports = {
  createProject,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
  exploreProjects,
  getSharedProject,
};
