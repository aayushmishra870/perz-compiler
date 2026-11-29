import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import {
  Play, Save, Plus, Trash2, FileCode, ChevronDown, Loader2,
} from "lucide-react";
import api from "../services/api";

/** Language → Monaco language id and boilerplate starter code */
const LANG_CONFIG = {
  javascript: {
    monacoLang: "javascript",
    boilerplate: `// JavaScript\nconsole.log("Hello, World!");`,
  },
  python: {
    monacoLang: "python",
    boilerplate: `# Python\nprint("Hello, World!")`,
  },
  cpp: {
    monacoLang: "cpp",
    boilerplate: `// C++\n#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Hello, World!" << endl;\n    return 0;\n}`,
  },
  c: {
    monacoLang: "c",
    boilerplate: `// C\n#include <stdio.h>\nint main() {\n    printf("Hello, World!\\n");\n    return 0;\n}`,
  },
  java: {
    monacoLang: "java",
    boilerplate: `// Java\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}`,
  },
};

/**
 * WorkspacePage Component
 * Full-featured coding workspace for a single project.
 *
 * Layout:
 * - LEFT SIDEBAR  : list of project files, add/delete file
 * - CENTER        : Monaco Editor with language dropdown
 * - BOTTOM PANEL  : stdin input, Run button, output/error console, Save button
 */
export default function WorkspacePage() {
  const { projectId } = useParams();

  // --- Project & Files ---
  const [project, setProject] = useState(null);
  const [files, setFiles] = useState([]);
  const [activeFile, setActiveFile] = useState(null); // Currently selected file object

  // --- Editor State ---
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("javascript");

  // --- New File Form ---
  const [showNewFileForm, setShowNewFileForm] = useState(false);
  const [newFilename, setNewFilename] = useState("");
  const [addingFile, setAddingFile] = useState(false);

  // --- Execution ---
  const [stdin, setStdin] = useState("");
  const [output, setOutput] = useState(null); // { stdout, stderr, exitCode, status }
  const [isRunning, setIsRunning] = useState(false);
  const [runError, setRunError] = useState("");

  // --- Save ---
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  // --- UI ---
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  /** Load project metadata + its files */
  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/projects/${projectId}`);
        setProject(data);
        setLanguage(data.language || "javascript");

        const fileList = data.files || [];
        setFiles(fileList);

        // Auto-select the first file
        if (fileList.length > 0) {
          setActiveFile(fileList[0]);
          setCode(fileList[0].content || "");
          setLanguage(fileList[0].language || data.language || "javascript");
        } else {
          // No files yet — load language boilerplate as a scratchpad
          setCode(LANG_CONFIG[data.language]?.boilerplate || "");
        }
      } catch (err) {
        setPageError(err.response?.data?.message || "Failed to load project");
      } finally {
        setPageLoading(false);
      }
    };
    load();
  }, [projectId]);

  /** Select a file from the sidebar and load its content into the editor */
  const handleSelectFile = useCallback((file) => {
    setActiveFile(file);
    setCode(file.content || "");
    setLanguage(file.language || "javascript");
    setOutput(null);
    setRunError("");
    setSaveMsg("");
  }, []);

  /** Add a new file to the project via POST /api/projects/:projectId/files */
  const handleAddFile = async (e) => {
    e.preventDefault();
    if (!newFilename.trim()) return;
    setAddingFile(true);
    try {
      const { data } = await api.post(`/projects/${projectId}/files`, {
        filename: newFilename.trim(),
        content: LANG_CONFIG[language]?.boilerplate || "",
        language,
      });
      setFiles((prev) => [...prev, data]);
      setActiveFile(data);
      setCode(data.content || "");
      setNewFilename("");
      setShowNewFileForm(false);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create file");
    } finally {
      setAddingFile(false);
    }
  };

  /** Delete a file from the project */
  const handleDeleteFile = async (fileId) => {
    try {
      await api.delete(`/projects/${projectId}/files/${fileId}`);
      const remaining = files.filter((f) => f._id !== fileId);
      setFiles(remaining);
      if (activeFile?._id === fileId) {
        if (remaining.length > 0) {
          handleSelectFile(remaining[0]);
        } else {
          setActiveFile(null);
          setCode("");
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete file");
    }
  };

  /**
   * Run code via POST /api/execute.
   * We always use the current language selected in the editor dropdown.
   * stdin is optional user input for programs that read from standard input.
   */
  const handleRun = async () => {
    setIsRunning(true);
    setOutput(null);
    setRunError("");
    try {
      const { data } = await api.post("/execute", {
        language,
        version: "*",
        sourceCode: code,
        stdin,
        projectId,
      });
      setOutput(data);
    } catch (err) {
      setRunError(err.response?.data?.message || "Execution failed");
    } finally {
      setIsRunning(false);
    }
  };

  /**
   * Save current editor content back to MongoDB via PUT /api/projects/:projectId/files/:fileId.
   * Also syncs the language change.
   */
  const handleSave = async () => {
    if (!activeFile) {
      setSaveMsg("Select or create a file first");
      return;
    }
    setIsSaving(true);
    setSaveMsg("");
    try {
      const { data } = await api.put(
        `/projects/${projectId}/files/${activeFile._id}`,
        { content: code, language }
      );
      // Update the saved file in local state
      setFiles((prev) => prev.map((f) => (f._id === data._id ? data : f)));
      setActiveFile(data);
      setSaveMsg("Saved ✓");
      setTimeout(() => setSaveMsg(""), 2500);
    } catch (err) {
      setSaveMsg(err.response?.data?.message || "Save failed");
    } finally {
      setIsSaving(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center text-slate-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading project…
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="mx-auto mt-10 max-w-lg rounded-xl border border-rose-500/30 bg-slate-900 p-6 text-center text-rose-400">
        {pageError}
      </div>
    );
  }

  const monacoLang = LANG_CONFIG[language]?.monacoLang || "plaintext";

  return (
    <div className="flex h-[calc(100vh-57px)] flex-col overflow-hidden">
      {/* ── TOP TOOLBAR ── */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate font-semibold text-white text-sm">
            {project?.title}
          </span>
          {activeFile && (
            <span className="text-slate-500 text-xs truncate">
              / {activeFile.filename}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Language selector */}
          <div className="relative flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-1">
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              {Object.keys(LANG_CONFIG).map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>

          {/* Save button */}
          <button
            onClick={handleSave}
            disabled={isSaving || !activeFile}
            className="flex items-center gap-1.5 rounded-md bg-slate-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-600 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? "Saving…" : "Save"}
          </button>
          {saveMsg && (
            <span className="text-xs font-medium text-indigo-300">{saveMsg}</span>
          )}

          {/* Run Code button */}
          <button
            onClick={handleRun}
            disabled={isRunning}
            className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {isRunning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            {isRunning ? "Running…" : "Run Code"}
          </button>
        </div>
      </div>

      {/* ── MAIN BODY: Sidebar + Editor + Output ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT SIDEBAR — File list */}
        <aside className="flex w-48 shrink-0 flex-col border-r border-slate-800 bg-slate-900 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
              Files
            </span>
            <button
              onClick={() => setShowNewFileForm((v) => !v)}
              title="Add file"
              className="rounded p-0.5 text-slate-400 transition hover:text-indigo-400"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* New file input form */}
          {showNewFileForm && (
            <form onSubmit={handleAddFile} className="border-b border-slate-800 p-2">
              <input
                autoFocus
                type="text"
                value={newFilename}
                onChange={(e) => setNewFilename(e.target.value)}
                placeholder="filename.py"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <div className="mt-1.5 flex gap-1">
                <button
                  type="submit"
                  disabled={addingFile}
                  className="flex-1 rounded bg-indigo-600 py-1 text-xs text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {addingFile ? "…" : "Add"}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowNewFileForm(false); setNewFilename(""); }}
                  className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-700"
                >
                  ✕
                </button>
              </div>
            </form>
          )}

          {/* File list */}
          <ul className="flex-1 overflow-y-auto py-1">
            {files.length === 0 && (
              <li className="px-3 py-4 text-center text-xs text-slate-500">
                No files yet.
                <br />Click + to add one.
              </li>
            )}
            {files.map((file) => (
              <li key={file._id}>
                <button
                  onClick={() => handleSelectFile(file)}
                  className={`group flex w-full items-center justify-between gap-1 px-3 py-1.5 text-left text-xs transition ${
                    activeFile?._id === file._id
                      ? "bg-indigo-600/20 text-indigo-300"
                      : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <FileCode className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{file.filename}</span>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteFile(file._id); }}
                    className="hidden shrink-0 rounded p-0.5 text-slate-500 transition hover:text-rose-400 group-hover:block"
                    title="Delete file"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* CENTER + RIGHT: Editor and Output stacked vertically */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Monaco Editor */}
          <div className="flex-1 overflow-hidden">
            <Editor
              height="100%"
              language={monacoLang}
              value={code}
              theme="vs-dark"
              onChange={(val) => setCode(val ?? "")}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 2,
                wordWrap: "on",
              }}
            />
          </div>

          {/* BOTTOM PANEL — stdin + output */}
          <div className="flex h-48 shrink-0 flex-col border-t border-slate-800 bg-slate-900 overflow-hidden">
            <div className="flex h-full gap-0">
              {/* Standard Input box */}
              <div className="flex w-48 shrink-0 flex-col border-r border-slate-800 p-2">
                <label className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  stdin
                </label>
                <textarea
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  placeholder="Program input…"
                  className="flex-1 resize-none rounded border border-slate-700 bg-slate-950 p-1.5 font-mono text-xs text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Output / Error Console */}
              <div className="flex flex-1 flex-col overflow-hidden p-2">
                <label className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Output
                  {output?.status && (
                    <span
                      className={`ml-2 font-normal normal-case ${
                        output.exitCode === 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {output.status}
                    </span>
                  )}
                </label>
                <div className="flex-1 overflow-y-auto rounded bg-slate-950 p-2 font-mono text-xs">
                  {isRunning && (
                    <span className="animate-pulse text-indigo-400">
                      Running…
                    </span>
                  )}
                  {!isRunning && runError && (
                    <pre className="whitespace-pre-wrap text-rose-400">{runError}</pre>
                  )}
                  {!isRunning && !runError && !output && (
                    <span className="text-slate-600">
                      Click &ldquo;Run Code&rdquo; to see output here.
                    </span>
                  )}
                  {!isRunning && output && (
                    <>
                      {/* output is the combined stdout+stderr from Piston API */}
                      {output.output && output.exitCode === 0 && (
                        <pre className="whitespace-pre-wrap text-emerald-300">{output.output}</pre>
                      )}
                      {/* Show stderr in red for compile/runtime errors */}
                      {output.stderr && (
                        <pre className="whitespace-pre-wrap text-rose-400">{output.stderr}</pre>
                      )}
                      {/* Fallback: stdout+stderr combined when exit code is non-zero */}
                      {output.exitCode !== 0 && !output.stderr && output.output && (
                        <pre className="whitespace-pre-wrap text-rose-400">{output.output}</pre>
                      )}
                      {!output.output && !output.stderr && (
                        <span className="text-slate-500">Program ran with no output.</span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
