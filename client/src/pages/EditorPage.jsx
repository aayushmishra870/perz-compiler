import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Play, Save, Share2, Check, Plus } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { LANGUAGES, getLanguageConfig } from "../constants/languages";
import CodeEditor from "../components/CodeEditor";
import OutputPanel from "../components/OutputPanel";

/**
 * EditorPage Component
 * Main workspace for writing, running, saving, and sharing code snippets.
 * Works both for new snippets ("/") and existing saved snippets ("/editor/:id").
 */
export default function EditorPage() {
  const { id } = useParams(); // Optional snippet ID when editing a saved snippet
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // Snippet state
  const [title, setTitle] = useState("Untitled Snippet");
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState(getLanguageConfig("javascript").boilerplate);
  const [stdin, setStdin] = useState("");
  const [shareId, setShareId] = useState(null);
  const [isPublic, setIsPublic] = useState(true);

  // UI feedback state
  const [isRunning, setIsRunning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [execError, setExecError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [copiedShare, setCopiedShare] = useState(false);

  /**
   * Load an existing snippet if an :id URL parameter is present,
   * or load forked code if the user clicked "Open Copy in Editor" from a shared link.
   */
  useEffect(() => {
    if (id) {
      const fetchSnippet = async () => {
        try {
          const { data } = await api.get(`/snippets/${id}`);
          setTitle(data.title);
          setLanguage(data.language);
          setCode(data.code);
          setStdin(data.stdin || "");
          setShareId(data.shareId);
          setIsPublic(data.isPublic);
        } catch (err) {
          setStatusMsg(err.response?.data?.message || "Could not load snippet");
        }
      };
      fetchSnippet();
    } else if (location.state?.forkedSnippet) {
      const forked = location.state.forkedSnippet;
      setTitle(`${forked.title} (Copy)`);
      setLanguage(forked.language);
      setCode(forked.code);
      setStdin(forked.stdin || "");
      setShareId(null);
    }
  }, [id, location.state]);

  /**
   * Switches the active programming language and resets starter boilerplate
   * if the user hasn't saved the snippet yet.
   */
  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (!id) {
      setCode(getLanguageConfig(newLang).boilerplate);
    }
    setResult(null);
    setExecError("");
  };

  /**
   * Sends the current code, language, and stdin to POST /api/execute.
   */
  const handleRunCode = async () => {
    setIsRunning(true);
    setExecError("");
    setResult(null);

    try {
      const { data } = await api.post("/execute", { language, code, stdin });
      setResult(data);
    } catch (err) {
      setExecError(
        err.response?.data?.message || "Failed to execute code. Check server logs."
      );
    } finally {
      setIsRunning(false);
    }
  };

  /**
   * Saves a new snippet or updates an existing snippet in MongoDB.
   * Requires the user to be logged in.
   */
  const handleSaveSnippet = async () => {
    if (!user) {
      setStatusMsg("Please login to save snippets.");
      navigate("/login");
      return;
    }

    setIsSaving(true);
    setStatusMsg("");

    try {
      if (id) {
        // Update existing snippet
        const { data } = await api.put(`/snippets/${id}`, {
          title,
          language,
          code,
          stdin,
          isPublic,
        });
        setShareId(data.shareId);
        setStatusMsg("Snippet updated!");
      } else {
        // Create new snippet and navigate to /editor/:newId
        const { data } = await api.post("/snippets", {
          title,
          language,
          code,
          stdin,
          isPublic,
        });
        setShareId(data.shareId);
        setStatusMsg("Snippet saved!");
        navigate(`/editor/${data._id}`, { replace: true });
      }
    } catch (err) {
      setStatusMsg(err.response?.data?.message || "Failed to save snippet");
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Copies the public share URL (/share/:shareId) to the user's clipboard.
   */
  const handleCopyShareLink = async () => {
    if (!shareId) return;
    const url = `${window.location.origin}/share/${shareId}`;
    await navigator.clipboard.writeText(url);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  /**
   * Resets the editor to start a brand-new snippet.
   */
  const handleNewSnippet = () => {
    setTitle("Untitled Snippet");
    setLanguage("javascript");
    setCode(getLanguageConfig("javascript").boilerplate);
    setStdin("");
    setShareId(null);
    setResult(null);
    setExecError("");
    setStatusMsg("");
    navigate("/");
  };

  const currentLangConfig = getLanguageConfig(language);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 p-4">
      {/* Top Toolbar: Title, Language Selector, and Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900 p-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Snippet Title Input */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Snippet title..."
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-medium text-white focus:border-indigo-500 focus:outline-none"
          />

          {/* Language Dropdown */}
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </select>

          {/* Public Visibility Toggle */}
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="rounded border-slate-600 accent-indigo-500"
            />
            Public Share
          </label>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {statusMsg && (
            <span className="text-xs font-medium text-indigo-300">{statusMsg}</span>
          )}

          {id && (
            <button
              onClick={handleNewSnippet}
              className="flex items-center gap-1.5 rounded-md border border-slate-700 px-3 py-1.5 text-sm text-slate-300 transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              <span>New</span>
            </button>
          )}

          <button
            onClick={handleRunCode}
            disabled={isRunning}
            className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            <span>{isRunning ? "Running..." : "Run Code"}</span>
          </button>

          <button
            onClick={handleSaveSnippet}
            disabled={isSaving}
            className="flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{isSaving ? "Saving..." : id ? "Update" : "Save"}</span>
          </button>

          {shareId && isPublic && (
            <button
              onClick={handleCopyShareLink}
              className="flex items-center gap-1.5 rounded-md border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-sm font-medium text-indigo-300 transition hover:bg-indigo-500/20"
            >
              {copiedShare ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span>Copied Link!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  <span>Share</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace: Monaco Editor (left) & Stdin/Output Panel (right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-[520px] lg:col-span-8">
          <CodeEditor
            language={currentLangConfig.monacoLang}
            value={code}
            onChange={setCode}
          />
        </div>

        <div className="lg:col-span-4">
          <OutputPanel
            stdin={stdin}
            onStdinChange={setStdin}
            result={result}
            error={execError}
            isRunning={isRunning}
          />
        </div>
      </div>
    </div>
  );
}
