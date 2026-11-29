// Import axios for calling the external sandboxed API, mongoose to check DB state, and Execution model
const axios = require("axios");
const mongoose = require("mongoose");
const Execution = require("../models/Execution");

/**
 * Helper: getApiConfig
 * Reads CODE_EXEC_API_URL and CODE_EXEC_API_KEY from environment variables
 * and builds the Authorization header needed for OnlineCompiler.io's Piston API.
 */
const getApiConfig = () => {
  const rawUrl = process.env.CODE_EXEC_API_URL || "";
  const baseUrl = rawUrl.replace(/\/+$/, ""); // Remove any trailing slash
  const apiKey = process.env.CODE_EXEC_API_KEY || "";

  const headers = {
    "Content-Type": "application/json",
  };

  if (apiKey) {
    headers.Authorization = apiKey;
  }

  return { baseUrl, headers };
};

/**
 * @desc    Execute user-submitted code inside an external sandboxed container (Piston API)
 * @route   POST /api/execute
 * @access  Private (protected by JWT middleware + rate limiter)
 *
 * WHY WE USE AN EXTERNAL SANDBOXED API INSTEAD OF RUNNING CODE ON OUR SERVER:
 * Running untrusted user code directly on our Node.js server (e.g., via child_process or eval)
 * is a major security risk:
 * 1. Arbitrary System Access (RCE): Malicious code could read .env secrets, delete files, or attack the OS.
 * 2. Resource Exhaustion: Infinite loops, memory leaks, or fork bombs could crash the entire server
 *    for all users.
 * 3. Missing Compilers: Our Node server doesn't need to install Python, GCC, Java, etc.
 *
 * An external sandboxed API (OnlineCompiler.io / Piston) runs each snippet inside an isolated,
 * disposable container with strict CPU, memory, and execution-time limits.
 */
const executeCode = async (req, res) => {
  try {
    const { language, version, sourceCode, code, stdin, projectId } = req.body;

    // Support sourceCode (preferred) or code as a fallback field name
    const codeToRun = sourceCode !== undefined ? sourceCode : code;

    if (!language || !codeToRun) {
      return res.status(400).json({
        message: "Language and sourceCode are required",
      });
    }

    const { baseUrl, headers } = getApiConfig();

    if (!baseUrl) {
      return res.status(500).json({
        message: "CODE_EXEC_API_URL is not configured in server/.env",
      });
    }

    // Build Piston-compatible request payload
    const pistonPayload = {
      language,
      version: version || "*",
      files: [{ content: codeToRun }],
      stdin: stdin || "",
    };

    // Forward code to the external sandboxed execution endpoint
    const response = await axios.post(`${baseUrl}/execute`, pistonPayload, {
      headers,
      timeout: 20000,
    });

    const data = response.data || {};
    const compileResult = data.compile || null;
    const runResult = data.run || {};

    // Check if compilation failed before execution (for C, C++, Java, etc.)
    const compileFailed = compileResult && compileResult.code !== 0;

    const stdout = runResult.stdout || "";
    const stderr = compileFailed
      ? compileResult.stderr || compileResult.output || runResult.stderr || ""
      : runResult.stderr || "";
    const output = compileFailed
      ? compileResult.output || stderr
      : runResult.output !== undefined
      ? runResult.output
      : `${stdout}${stderr}`;
    const exitCode = compileFailed
      ? compileResult.code ?? 1
      : runResult.code ?? 0;
    const status = compileFailed
      ? "Compilation Error"
      : exitCode === 0
      ? "Completed"
      : "Runtime Error";

    // Save execution log to MongoDB if the database is connected
    if (mongoose.connection.readyState === 1) {
      await Execution.create({
        userId: req.user._id,
        projectId: projectId || null,
        language,
        sourceCode: codeToRun,
        stdin: stdin || "",
        stdout,
        stderr,
        status,
      });
    }

    return res.json({
      stdout,
      stderr,
      output,
      exitCode,
      status,
    });
  } catch (error) {
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "Code execution failed";

    return res.status(error.response?.status || 500).json({
      message: errorMessage,
    });
  }
};

/**
 * @desc    Fetch available programming language runtimes from the Piston-compatible API
 * @route   GET /api/execute/runtimes
 * @access  Public
 */
const getRuntimes = async (req, res) => {
  try {
    const { baseUrl, headers } = getApiConfig();

    if (!baseUrl) {
      return res.status(500).json({
        message: "CODE_EXEC_API_URL is not configured in server/.env",
      });
    }

    const response = await axios.get(`${baseUrl}/runtimes`, {
      headers,
      timeout: 10000,
    });

    return res.json(response.data);
  } catch (error) {
    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      "Failed to fetch available runtimes";

    return res.status(error.response?.status || 500).json({
      message: errorMessage,
    });
  }
};

module.exports = {
  executeCode,
  getRuntimes,
};
