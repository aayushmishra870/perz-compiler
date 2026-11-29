import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus, Trash2, ExternalLink, Share2, Check,
  Globe, Lock, Code, X,
} from "lucide-react";
import api from "../services/api";

/** Language options for the create-project dropdown */
const LANGUAGES = ["javascript", "python", "cpp", "c", "java"];

/**
 * DashboardPage Component
 * Shows all projects owned by the logged-in user.
 * Features: Create Project modal, toggle visibility, copy share link, delete project.
 */
export default function DashboardPage() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  // --- Create Project Modal State ---
  const [showModal, setShowModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newLanguage, setNewLanguage] = useState("javascript");
  const [newVisibility, setNewVisibility] = useState("private");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  /** Fetch user's projects from GET /api/projects on page load */
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const { data } = await api.get("/projects");
        setProjects(data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load your projects");
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  /** Handle "Create Project" form submission */
  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setCreateError("Please enter a project title");
      return;
    }
    setCreating(true);
    setCreateError("");
    try {
      const { data } = await api.post("/projects", {
        title: newTitle.trim(),
        description: newDescription.trim(),
        language: newLanguage,
        visibility: newVisibility,
      });
      // Add the new project to the top of the list without re-fetching
      setProjects((prev) => [data, ...prev]);
      setShowModal(false);
      setNewTitle("");
      setNewDescription("");
      setNewLanguage("javascript");
      setNewVisibility("private");
      // Navigate straight into the new project's workspace
      navigate(`/workspace/${data._id}`);
    } catch (err) {
      setCreateError(err.response?.data?.message || "Failed to create project");
    } finally {
      setCreating(false);
    }
  };

  /**
   * Toggle project visibility between 'public' and 'private'
   * Uses PUT /api/projects/:id
   */
  const handleToggleVisibility = async (project) => {
    const newVis = project.visibility === "public" ? "private" : "public";
    try {
      const { data } = await api.put(`/projects/${project._id}`, {
        visibility: newVis,
      });
      setProjects((prev) =>
        prev.map((p) => (p._id === data._id ? data : p))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update visibility");
    }
  };

  /** Delete a project and clean up local state */
  const handleDelete = async (projectId) => {
    try {
      await api.delete(`/projects/${projectId}`);
      setProjects((prev) => prev.filter((p) => p._id !== projectId));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete project");
    }
  };

  /** Copy the public share URL to clipboard */
  const handleCopyShareLink = async (shareId, id) => {
    const url = `${window.location.origin}/share/${shareId}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">My Projects</h1>
          <p className="text-sm text-slate-400">
            Manage and open your coding projects.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Global error banner */}
      {error && (
        <div className="mb-4 rounded-md border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Project grid */}
      {loading ? (
        <p className="text-slate-400 animate-pulse">Loading your projects…</p>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-12 text-center">
          <Code className="mx-auto mb-3 h-10 w-10 text-slate-600" />
          <p className="text-slate-300">You haven&apos;t created any projects yet.</p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            Create Your First Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project._id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900 p-4 transition hover:border-slate-700"
            >
              <div className="mb-3">
                {/* Title and language badge */}
                <div className="mb-1 flex items-start justify-between gap-2">
                  <h2 className="truncate font-semibold text-white">
                    {project.title}
                  </h2>
                  <span className="shrink-0 rounded bg-indigo-500/15 px-2 py-0.5 text-xs font-medium uppercase text-indigo-300">
                    {project.language}
                  </span>
                </div>
                {/* Description */}
                {project.description && (
                  <p className="mb-2 text-xs text-slate-400 line-clamp-2">
                    {project.description}
                  </p>
                )}
                {/* Visibility badge */}
                <div className="flex items-center gap-1 text-xs">
                  {project.visibility === "public" ? (
                    <Globe className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  <span className={project.visibility === "public" ? "text-emerald-400" : "text-slate-500"}>
                    {project.visibility}
                  </span>
                </div>
              </div>

              {/* Footer row: date + action buttons */}
              <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-500">
                <span>{new Date(project.updatedAt).toLocaleDateString()}</span>

                <div className="flex items-center gap-1.5">
                  {/* Open in workspace */}
                  <button
                    onClick={() => navigate(`/workspace/${project._id}`)}
                    title="Open project"
                    className="flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-slate-200 transition hover:bg-slate-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open</span>
                  </button>

                  {/* Toggle visibility */}
                  <button
                    onClick={() => handleToggleVisibility(project)}
                    title={`Make ${project.visibility === "public" ? "private" : "public"}`}
                    className="rounded bg-slate-800 p-1.5 text-slate-300 transition hover:bg-slate-700"
                  >
                    {project.visibility === "public" ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <Globe className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {/* Copy share link (only for public projects) */}
                  {project.visibility === "public" && (
                    <button
                      onClick={() => handleCopyShareLink(project.shareId, project._id)}
                      title="Copy share link"
                      className="rounded bg-slate-800 p-1.5 text-slate-300 transition hover:bg-indigo-600 hover:text-white"
                    >
                      {copiedId === project._id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Share2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}

                  {/* Delete */}
                  <button
                    onClick={() => handleDelete(project._id)}
                    title="Delete project"
                    className="rounded bg-slate-800 p-1.5 text-slate-300 transition hover:bg-rose-600 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Create Project Modal ── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            {/* Modal header */}
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">New Project</h2>
              <button
                onClick={() => { setShowModal(false); setCreateError(""); }}
                className="rounded p-1 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 rounded-md border border-rose-500/40 bg-rose-500/10 p-2.5 text-sm text-rose-300">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm text-slate-300">
                  Project Title <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="My Awesome Project"
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm text-slate-300">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="What does this project do?"
                  className="w-full resize-none rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm text-slate-300">Language</label>
                  <select
                    value={newLanguage}
                    onChange={(e) => setNewLanguage(e.target.value)}
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm text-slate-300">Visibility</label>
                  <select
                    value={newVisibility}
                    onChange={(e) => setNewVisibility(e.target.value)}
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="private">🔒 Private</option>
                    <option value="public">🌐 Public</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setCreateError(""); }}
                  className="flex-1 rounded-md border border-slate-700 py-2 text-sm text-slate-300 transition hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 rounded-md bg-indigo-600 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                >
                  {creating ? "Creating…" : "Create & Open"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
