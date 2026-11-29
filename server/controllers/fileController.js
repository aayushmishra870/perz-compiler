// Import Project and File models
const Project = require("../models/Project");
const File = require("../models/File");

/**
 * Helper: verifyProjectOwnership
 * Ensures the project exists and belongs to the logged-in user before modifying its files.
 */
const verifyProjectOwnership = async (projectId, userId, res) => {
  const project = await Project.findById(projectId);

  if (!project) {
    res.status(404).json({ message: "Project not found" });
    return null;
  }

  if (project.owner.toString() !== userId.toString()) {
    res.status(403).json({
      message: "Not authorized. Only the project owner can modify files.",
    });
    return null;
  }

  return project;
};

/**
 * @desc    List all files inside a project
 * @route   GET /api/projects/:projectId/files
 * @access  Private (owner can read private project files; any user can read public)
 */
const getProjectFiles = async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const isOwner = project.owner.toString() === req.user._id.toString();
    if (project.visibility === "private" && !isOwner) {
      return res.status(403).json({
        message: "Access denied. This project is private.",
      });
    }

    const files = await File.find({ projectId: project._id }).sort({
      filename: 1,
    });

    return res.json(files);
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to fetch project files",
    });
  }
};

/**
 * @desc    Create a new file inside a project (owner only)
 * @route   POST /api/projects/:projectId/files
 * @access  Private
 */
const createFile = async (req, res) => {
  try {
    const project = await verifyProjectOwnership(
      req.params.projectId,
      req.user._id,
      res
    );
    if (!project) return;

    const { filename, content, language } = req.body;

    if (!filename || !filename.trim()) {
      return res.status(400).json({ message: "Filename is required" });
    }

    const file = await File.create({
      projectId: project._id,
      filename: filename.trim(),
      content: content || "",
      language: language || project.language,
    });

    return res.status(201).json(file);
  } catch (error) {
    // Handle MongoDB duplicate key error when a file with the same name already exists
    if (error.code === 11000) {
      return res.status(400).json({
        message: "A file with this name already exists in the project",
      });
    }
    return res.status(500).json({
      message: error.message || "Failed to create file",
    });
  }
};

/**
 * @desc    Update a file's filename, content, or language (owner only)
 * @route   PUT /api/projects/:projectId/files/:fileId
 * @access  Private
 */
const updateFile = async (req, res) => {
  try {
    const project = await verifyProjectOwnership(
      req.params.projectId,
      req.user._id,
      res
    );
    if (!project) return;

    const file = await File.findOne({
      _id: req.params.fileId,
      projectId: project._id,
    });

    if (!file) {
      return res.status(404).json({ message: "File not found in this project" });
    }

    const { filename, content, language } = req.body;

    if (filename !== undefined) file.filename = filename.trim();
    if (content !== undefined) file.content = content;
    if (language !== undefined) file.language = language;

    const updatedFile = await file.save();
    return res.json(updatedFile);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "Another file with this name already exists in the project",
      });
    }
    return res.status(500).json({
      message: error.message || "Failed to update file",
    });
  }
};

/**
 * @desc    Delete a file from a project (owner only)
 * @route   DELETE /api/projects/:projectId/files/:fileId
 * @access  Private
 */
const deleteFile = async (req, res) => {
  try {
    const project = await verifyProjectOwnership(
      req.params.projectId,
      req.user._id,
      res
    );
    if (!project) return;

    const file = await File.findOne({
      _id: req.params.fileId,
      projectId: project._id,
    });

    if (!file) {
      return res.status(404).json({ message: "File not found in this project" });
    }

    await file.deleteOne();
    return res.json({ message: "File deleted successfully" });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to delete file",
    });
  }
};

module.exports = {
  getProjectFiles,
  createFile,
  updateFile,
  deleteFile,
};
