import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Heart, Bookmark, ExternalLink } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

/**
 * ExplorePage Component
 * Browse all public projects, search by title, filter by language.
 * Logged-in users can like and bookmark any public project.
 */
export default function ExplorePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("all");

  // Track local liked/bookmarked state to give instant UI feedback
  const [liked, setLiked] = useState({});       // { projectId: true/false }
  const [bookmarked, setBookmarked] = useState({}); // { projectId: true/false }
  const [likeCounts, setLikeCounts] = useState({});  // { projectId: number }

  const LANG_OPTIONS = ["all", "javascript", "python", "cpp", "c", "java"];

  /** Fetch public projects from GET /api/projects/explore?search=...&language=... */
  const fetchProjects = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (language !== "all") params.language = language;

  const { data } = await api.get("/projects/explore", { params });
      const list = Array.isArray(data) ? data : data?.projects || [];
      setProjects(list);

      // Seed likeCounts from API response
      const counts = {};
      list.forEach((p) => { counts[p._id] = p.likesCount ?? 0; });
      setLikeCounts(counts);
    } catch (err) {
      console.error("Failed to load public projects:", err.message);
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch whenever search or language filter changes
  useEffect(() => {
    const timer = setTimeout(fetchProjects, 350); // debounce search input
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, language]);

  /**
   * Toggle like on a project — calls POST /api/projects/:id/like.
   * Requires the user to be logged in.
   */
  const handleLike = async (projectId) => {
    if (!user) { navigate("/login"); return; }
    try {
      const { data } = await api.post(`/projects/${projectId}/like`);
      setLiked((prev) => ({ ...prev, [projectId]: data.liked }));
      setLikeCounts((prev) => ({ ...prev, [projectId]: data.likesCount }));
    } catch (err) {
      console.error("Like failed:", err.message);
    }
  };

  /**
   * Toggle bookmark on a project — calls POST /api/projects/:id/bookmark.
   */
  const handleBookmark = async (projectId) => {
    if (!user) { navigate("/login"); return; }
    try {
      const { data } = await api.post(`/projects/${projectId}/bookmark`);
      setBookmarked((prev) => ({ ...prev, [projectId]: data.bookmarked }));
    } catch (err) {
      console.error("Bookmark failed:", err.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Explore Projects</h1>
        <p className="text-sm text-slate-400">
          Browse public projects from the Perz community.
        </p>
      </div>

      {/* Search + Filter bar */}
      <div className="mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects…"
            className="w-full rounded-md border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
        >
          {LANG_OPTIONS.map((l) => (
            <option key={l} value={l}>
              {l === "all" ? "All Languages" : l}
            </option>
          ))}
        </select>
      </div>

      {/* Projects grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-xl border border-slate-800 bg-slate-900" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-12 text-center text-slate-400">
          No public projects found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project._id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900 p-4 transition hover:border-slate-700"
            >
              <div className="mb-3">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <h2 className="truncate font-semibold text-white">
                    {project.title}
                  </h2>
                  <span className="shrink-0 rounded bg-indigo-500/15 px-2 py-0.5 text-xs font-medium uppercase text-indigo-300">
                    {project.language}
                  </span>
                </div>

                {project.description && (
                  <p className="mb-2 text-xs text-slate-400 line-clamp-2">
                    {project.description}
                  </p>
                )}

                <p className="text-xs text-slate-500">
                  by{" "}
                  <span className="font-medium text-slate-300">
                    {project.owner?.username || project.owner?.name || "unknown"}
                  </span>
                  {" · "}
                  {new Date(project.updatedAt).toLocaleDateString()}
                </p>
              </div>

              {/* Footer: Like, Bookmark, Open */}
              <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                <div className="flex items-center gap-3">
                  {/* Like button */}
                  <button
                    onClick={() => handleLike(project._id)}
                    className={`flex items-center gap-1 text-xs transition ${
                      liked[project._id]
                        ? "text-rose-400"
                        : "text-slate-400 hover:text-rose-400"
                    }`}
                  >
                    <Heart
                      className="h-4 w-4"
                      fill={liked[project._id] ? "currentColor" : "none"}
                    />
                    <span>{likeCounts[project._id] ?? 0}</span>
                  </button>

                  {/* Bookmark button */}
                  <button
                    onClick={() => handleBookmark(project._id)}
                    className={`flex items-center gap-1 text-xs transition ${
                      bookmarked[project._id]
                        ? "text-amber-400"
                        : "text-slate-400 hover:text-amber-400"
                    }`}
                    title={bookmarked[project._id] ? "Remove bookmark" : "Bookmark"}
                  >
                    <Bookmark
                      className="h-4 w-4"
                      fill={bookmarked[project._id] ? "currentColor" : "none"}
                    />
                  </button>
                </div>

                {/* View shared project */}
                <a
                  href={`/share/${project.shareId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-xs text-slate-200 transition hover:bg-slate-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
