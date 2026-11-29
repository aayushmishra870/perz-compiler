// Import Snippet model to perform database operations
const Snippet = require("../models/Snippet");

/**
 * @desc    Create and save a new code snippet
 * @route   POST /api/snippets
 * @access  Private
 */
const createSnippet = async (req, res) => {
  try {
    const { title, language, code, stdin, isPublic } = req.body;

    if (!code) {
      return res.status(400).json({ message: "Code content cannot be empty" });
    }

    // Create a new snippet linked to the currently logged-in user
    const snippet = await Snippet.create({
      title: title || "Untitled Snippet",
      language: language || "javascript",
      code,
      stdin: stdin || "",
      isPublic: isPublic !== undefined ? isPublic : true,
      user: req.user._id,
    });

    return res.status(201).json(snippet);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to save snippet" });
  }
};

/**
 * @desc    Get all snippets belonging to the logged-in user
 * @route   GET /api/snippets
 * @access  Private
 */
const getUserSnippets = async (req, res) => {
  try {
    // Find snippets owned by the user and sort newest first
    const snippets = await Snippet.find({ user: req.user._id }).sort({
      updatedAt: -1,
    });

    return res.json(snippets);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to fetch snippets" });
  }
};

/**
 * @desc    Get a single snippet by its MongoDB _id (owner only)
 * @route   GET /api/snippets/:id
 * @access  Private
 */
const getSnippetById = async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.id);

    if (!snippet) {
      return res.status(404).json({ message: "Snippet not found" });
    }

    // Ensure only the owner can open this private edit endpoint
    if (snippet.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to access this snippet" });
    }

    return res.json(snippet);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to fetch snippet" });
  }
};

/**
 * @desc    Update an existing snippet's title, language, code, stdin, or visibility
 * @route   PUT /api/snippets/:id
 * @access  Private
 */
const updateSnippet = async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.id);

    if (!snippet) {
      return res.status(404).json({ message: "Snippet not found" });
    }

    // Verify ownership before updating
    if (snippet.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to update this snippet" });
    }

    const { title, language, code, stdin, isPublic } = req.body;

    // Update only the fields that were provided in the request
    snippet.title = title !== undefined ? title : snippet.title;
    snippet.language = language !== undefined ? language : snippet.language;
    snippet.code = code !== undefined ? code : snippet.code;
    snippet.stdin = stdin !== undefined ? stdin : snippet.stdin;
    snippet.isPublic = isPublic !== undefined ? isPublic : snippet.isPublic;

    const updatedSnippet = await snippet.save();
    return res.json(updatedSnippet);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to update snippet" });
  }
};

/**
 * @desc    Delete a snippet by its MongoDB _id
 * @route   DELETE /api/snippets/:id
 * @access  Private
 */
const deleteSnippet = async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.id);

    if (!snippet) {
      return res.status(404).json({ message: "Snippet not found" });
    }

    // Verify ownership before deleting
    if (snippet.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this snippet" });
    }

    await snippet.deleteOne();
    return res.json({ message: "Snippet deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to delete snippet" });
  }
};

/**
 * @desc    Get a publicly shared snippet using its short shareId
 * @route   GET /api/snippets/share/:shareId
 * @access  Public
 */
const getSharedSnippet = async (req, res) => {
  try {
    // Populate author's name (only the name field, keeping email private)
    const snippet = await Snippet.findOne({ shareId: req.params.shareId }).populate(
      "user",
      "name"
    );

    if (!snippet || !snippet.isPublic) {
      return res.status(404).json({ message: "Shared snippet not found or is private" });
    }

    return res.json(snippet);
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to load shared snippet" });
  }
};

module.exports = {
  createSnippet,
  getUserSnippets,
  getSnippetById,
  updateSnippet,
  deleteSnippet,
  getSharedSnippet,
};
